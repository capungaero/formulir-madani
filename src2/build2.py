#!/usr/bin/env python3
"""Assemble the three online form pages (step-by-step design)."""
import base64, json, pathlib

SRC = pathlib.Path(__file__).parent
OUT = SRC.parent
b64 = lambda p: base64.b64encode(p.read_bytes()).decode()
css = (SRC / 'wizard.css').read_text(encoding='utf-8')
wiz = (SRC / 'wizard.js').read_text(encoding='utf-8')
siswa = (SRC / 'siswa.js').read_text(encoding='utf-8')
waw = (SRC / 'waw.js').read_text(encoding='utf-8')
waw2 = (SRC / 'waw2.js').read_text(encoding='utf-8')
KOP = 'data:image/jpeg;base64,' + b64(SRC.parent / 'src' / 'kop.jpg')
from PIL import Image as _I
_kw, _kh = _I.open(SRC.parent / 'src' / 'kop.jpg').size
KOP_R = round(_kh / _kw, 5)
L1 = 'data:image/jpeg;base64,' + b64(SRC / 'logo1.jpg')
L2 = 'data:image/jpeg;base64,' + b64(SRC / 'logo2.jpg')
FONTS = '<link rel="preconnect" href="https://fonts.googleapis.com"><link rel="preconnect" href="https://fonts.gstatic.com" crossorigin><link href="https://fonts.googleapis.com/css2?family=Plus+Jakarta+Sans:wght@400;500;600;700;800&display=swap" rel="stylesheet">'
JSPDF = '<script src="https://cdnjs.cloudflare.com/ajax/libs/jspdf/2.5.1/jspdf.umd.min.js"></script>'
DL = ('<datalist id="dl_agama"><option value="Islam"><option value="Kristen Protestan"><option value="Katolik"><option value="Hindu"><option value="Buddha"><option value="Konghucu"></datalist>'
      '<datalist id="dl_wn"><option value="WNI"><option value="WNA"></datalist>')
import csv
_D = pathlib.Path('/tmp/claude-0/-home-user/30a7b560-689d-574f-bba1-d8f9504478dc/scratchpad/idn/package/data')
_CACHE = SRC / 'wilayah.json'
if _D.exists():
    _prov = list(csv.DictReader(open(_D / 'provinces.csv', encoding='utf-8')))
    _reg = list(csv.DictReader(open(_D / 'regencies.csv', encoding='utf-8')))
    _pi = {p['code']: i for i, p in enumerate(_prov)}
    _CACHE.write_text(encoding='utf-8', newline='\n', data=json.dumps({'prov': [p['name'] for p in _prov], 'kota': [[r['name'], _pi[r['province_code']]] for r in _reg]}, ensure_ascii=False))
_W = json.loads(_CACHE.read_text(encoding='utf-8'))
DL += '<datalist id="dl_prov">' + ''.join(f'<option value="{p}">' for p in _W['prov']) + '</datalist>'
KOTA_JS = 'window.PROV=' + json.dumps(_W['prov'], ensure_ascii=False) + ';window.KOTA=' + json.dumps(_W['kota'], ensure_ascii=False, separators=(',', ':')) + ';'
SIGN = ('Demikianlah data pribadi siswa saya isi dengan benar dan saya menyetujui bahwa data tersebut dapat digunakan '
        'dalam ruang lingkup kepentingan pendidikan siswa. Apabila dikemudian hari terbukti saya memberikan informasi yang '
        'tidak benar sebagaimana mestinya maka saya bersedia dikenakan sanksi sesuai dengan ketentuan yang berlaku.')


def j(o):
    return json.dumps(o, ensure_ascii=False).replace('<', '\\u003c')


def page(title, org, h1, who, logos, cfg, schema, extra_btns='', body_cls='', boot='<script>W.boot();</script>'):
    imgs = ''.join(f'<img src="{s}" alt="{a}">' for s, a in logos)
    return f'''<title>{title}</title>
<meta name="claude:viewport-fit-sides" content="cover">
{FONTS}
<style>{css}</style>
<header class="band pad-x"><div class="in">
  <div class="logos">{imgs}</div>
  <div><p class="org">{org}</p><h1 id="bandH1">{h1}</h1><p class="who" id="bandWho">{who}</p>{ADDR}</div>
  <div class="adm">{extra_btns}<button type="button" class="bbtn" id="btnData" hidden>Data masuk</button></div>
</div></header>
<div class="track pad-x" id="track"><div class="in"><div class="bar"><i id="bar"></i></div><nav class="steps" id="steps" aria-label="Langkah pengisian"></nav></div></div>
<main class="pad-x{body_cls}" id="main"><div class="col"><p>Memuat formulir…</p></div></main>
<nav class="nav pad-x" id="nav"><div class="in"><div class="col"><button type="button" class="btn ghost" id="prev">‹ Kembali</button><button type="button" class="btn ghost sm" id="restart">Mulai dari awal</button><span class="where" id="where"></span><button type="button" class="btn" id="next">Lanjut ›</button></div></div></nav>
{DL}
<script>window.FORM={j(cfg)};window.KOP="{KOP}";window.KOP_R={KOP_R};</script>
<script>{schema}</script>
<script>{wiz}</script>
{boot}
{JSPDF}
'''


def siswa_cfg(variant, lvl):
    return {
        'key': 'v2-' + variant, 'variant': variant, 'short': 'Formulir ' + lvl.replace(' / ', '-'),
        'pdfTitle': ['DATA PRIBADI SISWA', lvl], 'kop': True, 'wa': '6282120208727', 'nameKey': 'nama', 'sign': SIGN,
        'doneTitle': 'Kirim formulir',
        'doneNote': 'Unduh formulir sebagai PDF lalu kirimkan ke sekolah, atau kirim ringkasannya lewat WhatsApp ke 0821-2020-8727.',
        'doneNoteDb': 'Tekan "Kirim ke sekolah" agar formulir beserta tanda tangan langsung diterima sekolah. Anda juga bisa menyimpan PDF-nya atau mengirim ringkasan lewat WhatsApp.',
        'sendLabel': 'Kirim ke sekolah', 'listTitle': 'Formulir masuk – ' + lvl, 'dataLabel': 'Data masuk'}


LOGOS = [(L1, 'Logo Pusat Layanan Psikologi Madani Islamic School'), (L2, 'Logo Yayasan Garis Pena')]
ORG = 'Pusat Layanan Psikologi Madani Islamic School'
WHO = 'Yayasan Garis Pena'
ADDR = ('<p class="addr"><span>Jl. Raflesia No. 32, Kel. Koto Tangah, Kec. Payakumbuh Barat, Kota Payakumbuh – 26223</span>'
        '<span>No. HP: <a href="https://wa.me/6282120208727" target="_blank" rel="noopener">0821-2020-8727</a> · Email: pusatlayananpsikologimadani@gmail.com</span></p>')
combo = {'key': 'v3-tksd', 'variant': 'tksd', 'short': 'Formulir TK-SD', 'pdfTitle': ['DATA PRIBADI SISWA', 'TK / SD'], 'kop': True,
         'nameKey': 'nama', 'sign': SIGN, 'actions': ['send'], 'sendAlways': True, 'sendLabel': 'Simpan',
         'fallbackWa': True, 'wa': '6282120208727', 'waShow': '0821-2020-8727', 'pdfLabel': 'Unduh PDF', 'waLabel': 'Kirim ke WhatsApp sekolah',
         'fbTitle': 'Kirim formulir ke sekolah', 'fbNote': 'Dua langkah saja:',
         'doneTitle': 'Simpan formulir', 'doneNote': 'Tekan "Simpan" untuk mengirim formulir ini beserta tanda tangan ke sekolah.',
         'noDbMsg': 'Formulir belum bisa disimpan: link ini perlu dibuka dengan akun yang diberi akses oleh sekolah. Silakan hubungi pihak sekolah.',
         'failMsg': 'Formulir belum bisa disimpan. Akun Anda belum diberi izin menyimpan oleh sekolah; silakan hubungi pihak sekolah'}
guru_js = (SRC / 'guru.js').read_text(encoding='utf-8')
waw2_guru = waw2.replace('const F = window.FORM;', 'const F = window.WAW2 = {};', 1)  # skema wawancara 2 untuk tampilan gabungan di halaman guru
assert 'window.WAW2' in waw2_guru
kota_js = (SRC / 'kota.js').read_text(encoding='utf-8')
route_js = (SRC / 'route.js').read_text(encoding='utf-8')
(OUT / 'tk-sd.html').write_text(encoding='utf-8', newline='\n', data=page('Formulir Siswa', ORG, 'Data Pribadi Siswa', WHO, LOGOS, combo, siswa,
                                     boot=f'<script>{KOTA_JS}</script>\n<script>{kota_js}</script>\n<script>{waw2_guru}</script>\n<script>{guru_js}</script>\n<script>{route_js}</script>'))
BASE = 'https://claude.ai/artifact/TZfPK3UzusKNF87DYMrUTj'
(OUT / 'smp-sma.html').write_text(encoding='utf-8', newline='\n', data=f'''<title>Formulir SMP-SMA</title>
<meta name="claude:viewport-fit-sides" content="cover">
{FONTS}
<style>{css}
.moved{{max-width:620px}}.moved h2{{font-size:clamp(24px,3.4vw,32px);letter-spacing:-.02em;margin:0 0 8px}}.moved p{{color:var(--mute);margin:0 0 20px}}</style>
<header class="band pad-x"><div class="in"><div class="logos">{''.join(f'<img src="{s_}" alt="{a}">' for s_, a in LOGOS)}</div>
<div><p class="org">{ORG}</p><h1>Data Pribadi Siswa <span class="nw">SMP / SMA</span></h1><p class="who">{WHO}</p>{ADDR}</div><div></div></div></header>
<main class="pad-x"><div class="col moved"><h2>Formulir sudah pindah ke link baru</h2>
<p>Silakan isi formulir Data Pribadi Siswa SMP/SMA melalui tombol di bawah ini.</p>
<a class="btn" href="{BASE}#smp-sma" target="_top">Buka formulir SMP/SMA</a></div></main>
''')

waw_cfg = {'key': 'v2-waw', 'short': 'Wawancara', 'pdfTitle': ['WAWANCARA WALIMURID BARU', 'SDIT MADANI ISLAMIC SCHOOL'], 'kop': False, 'wa': None,
           'nameKey': 'nama', 'sign': None, 'doneTitle': 'Selesai wawancara', 'doneNote': 'Unduh hasil wawancara sebagai PDF.',
           'doneNoteDb': 'Simpan hasil wawancara ke data sekolah, atau unduh sebagai PDF.', 'sendLabel': 'Simpan hasil wawancara',
           'listTitle': 'Hasil wawancara tersimpan', 'dataLabel': 'Hasil tersimpan'}
btns = '<button type="button" class="bbtn" id="btnEdit">Edit pertanyaan</button><button type="button" class="bbtn" id="btnAdd">+ Tambah pertanyaan</button>'
(OUT / 'wawancara.html').write_text(encoding='utf-8', newline='\n', data=page('Wawancara Walimurid Baru', 'SDIT Madani Islamic School', 'Wawancara Walimurid Baru', WHO, [LOGOS[1]], waw_cfg, waw, btns, ' waw'))
for f in ('tk-sd.html', 'smp-sma.html', 'wawancara.html'):
    print(f, (OUT / f).stat().st_size)

# ======================= VERSI VPS =======================
VPS = OUT / 'vps' / 'app' / 'public'
VPS.mkdir(parents=True, exist_ok=True)
shim_js = (SRC / 'vps-shim.js').read_text(encoding='utf-8')
auth_js = (SRC / 'vps-auth.js').read_text(encoding='utf-8')


# gambar kop dan logo disajikan sebagai file terpisah (bisa di-cache browser), bukan ditanam di setiap halaman
import shutil
(VPS / 'img').mkdir(parents=True, exist_ok=True)
shutil.copyfile(SRC.parent / 'src' / 'kop.jpg', VPS / 'img' / 'kop.jpg')
shutil.copyfile(SRC / 'logo1.jpg', VPS / 'img' / 'logo1.jpg')
shutil.copyfile(SRC / 'logo2.jpg', VPS / 'img' / 'logo2.jpg')


def vps_doc(frag, title_note=''):
    # jspdf tidak lagi dimuat di awal: W.pdfReady() memuatnya saat PDF akan dibuat
    frag = frag.replace(JSPDF, '').replace(KOP, '/img/kop.jpg').replace(L1, '/img/logo1.jpg').replace(L2, '/img/logo2.jpg')
    frag = frag.replace('<meta name="claude:viewport-fit-sides" content="cover">\n', '')
    return ('<!doctype html>\n<html lang="id">\n<head>\n<meta charset="utf-8">\n'
            '<meta name="viewport" content="width=device-width,initial-scale=1,viewport-fit=cover">\n'
            f'<link rel="icon" href="data:image/jpeg;base64,{b64(SRC / "logo2.jpg")}">\n'
            f'<script>{shim_js}</script>\n</head>\n<body>\n{frag}\n<script>{auth_js}</script>\n</body>\n</html>\n')


GURU_DENIED = 'Halaman ini khusus guru. Tekan tombol "Masuk guru" di bagian ungu di atas, lalu masukkan kata sandi guru.'
combo_vps = {**combo, 'guruDenied': GURU_DENIED,
             'noDbMsg': 'Formulir belum bisa disimpan karena server tidak dapat dihubungi. Periksa koneksi internet lalu coba lagi.',
             'failMsg': 'Formulir belum bisa disimpan. Periksa koneksi internet lalu coba lagi'}
(VPS / 'formulir.html').write_text(encoding='utf-8', newline='\n', data=vps_doc(page('Formulir Siswa', ORG, 'Data Pribadi Siswa', WHO, LOGOS, combo_vps, siswa,
                                   boot=f'<script>{KOTA_JS}</script>\n<script>{kota_js}</script>\n<script>{waw2_guru}</script>\n<script>{guru_js}</script>\n<script>{route_js}</script>')))
(VPS / 'wawancara.html').write_text(encoding='utf-8', newline='\n', data=vps_doc(page('Wawancara Walimurid Baru', 'SDIT Madani Islamic School', 'Wawancara Walimurid Baru', WHO,
                                    [LOGOS[1]], waw_cfg, waw, btns, ' waw')))
waw2_cfg = {**waw_cfg, 'key': 'v2-waw2', 'short': 'Wawancara Walimurid 2'}
(VPS / 'wawancara2.html').write_text(encoding='utf-8', newline='\n', data=vps_doc(page('Wawancara Walimurid 2', 'SDIT Madani Islamic School', 'Wawancara Walimurid 2', WHO,
                                    [LOGOS[1]], waw2_cfg, waw2, '', ' waw')))
CARDS = [('/tk-sd', 'Data Pribadi Siswa TK / SD', 'Untuk orang tua calon siswa TK dan SD.'),
         ('/smp-sma', 'Data Pribadi Siswa SMP / SMA', 'Untuk orang tua calon siswa SMP dan SMA.'),
         ('/wawancara', 'Wawancara Walimurid Baru', 'Lembar wawancara walimurid SDIT Madani Islamic School.'),
         ('/wawancara2', 'Wawancara Walimurid 2', 'Lembar wawancara orang tua calon siswa baru (versi lengkap).'),
         ('/guru', 'Halaman Guru', 'Memeriksa hasil isian orang tua. Perlu kata sandi guru.')]
(VPS / 'index.html').write_text(encoding='utf-8', newline='\n', data=vps_doc(f'''<title>Formulir Madani Islamic School</title>
{FONTS}
<style>{css}
.hub{{display:grid;gap:14px;max-width:760px}}
.hub a{{display:block;border:1.5px solid var(--line);border-radius:16px;padding:18px 20px;text-decoration:none;color:var(--ink)}}
.hub a:hover{{border-color:var(--teal);background:color-mix(in srgb,var(--teal) 6%,var(--bg))}}
.hub b{{display:block;font-size:19px;letter-spacing:-.01em}}.hub span{{color:var(--mute);font-size:15px}}
main{{padding-bottom:60px}}</style>
<header class="band pad-x"><div class="in"><div class="logos">{''.join(f'<img src="{s_}" alt="{a}">' for s_, a in LOGOS)}</div>
<div><p class="org">{ORG}</p><h1>Formulir Pendaftaran</h1><p class="who">{WHO}</p>{ADDR}</div><div class="adm"></div></div></header>
<main class="pad-x"><div class="col"><nav class="hub" aria-label="Daftar formulir">{''.join(f'<a href="{h}"><b>{t}</b><span>{d}</span></a>' for h, t, d in CARDS)}</nav></div></main>
<script>window.W={{modal:h=>{{const o=document.createElement('div');o.className='ov';o.id='ov';o.innerHTML='<div class="modal" role="dialog" aria-modal="true">'+h+'</div>';o.addEventListener('click',e=>{{if(e.target===o||e.target.closest('[data-close]'))o.remove();}});document.body.appendChild(o);return o;}}}};</script>'''))
for f in ('index.html', 'formulir.html', 'wawancara.html', 'wawancara2.html'):
    print('vps/' + f, (VPS / f).stat().st_size)
