#!/usr/bin/env node
/*
 * Server formulir Madani Islamic School.
 * Hanya memakai modul bawaan Node.js (tanpa npm install).
 *
 * Variabel lingkungan:
 *   GURU_PASSWORD  kata sandi halaman guru (wajib, minimal 8 karakter)
 *   PORT           port server (bawaan 3000)
 *   HOST           alamat dengar (bawaan 127.0.0.1, di belakang nginx)
 *   DATA_DIR       folder data (bawaan ./data)
 *   TRUST_PROXY    "1" bila di belakang nginx, agar IP asli pengunjung terbaca
 */
'use strict';
const http = require('http');
const fs = require('fs');
const path = require('path');
const crypto = require('crypto');

const PORT = +process.env.PORT || 3000;
const HOST = process.env.HOST || '127.0.0.1';
const DATA_DIR = path.resolve(process.env.DATA_DIR || path.join(__dirname, 'data'));
const PUB = path.join(__dirname, 'public');
const PASS = process.env.GURU_PASSWORD || '';
const TRUST_PROXY = process.env.TRUST_PROXY === '1';
const MAX_BODY = 3 * 1024 * 1024; // 3 MB per kiriman (cukup untuk tanda tangan)
const SESSION_DAYS = 30;

if (PASS.length < 8) { console.error('GURU_PASSWORD belum diatur atau kurang dari 8 karakter.'); process.exit(1); }
fs.mkdirSync(DATA_DIR, { recursive: true, mode: 0o700 });

/* ---------- penyimpanan: satu file JSON, ditulis secara atomik ---------- */
const STORE = path.join(DATA_DIR, 'store.json');
let db = {};
try { db = JSON.parse(fs.readFileSync(STORE, 'utf8')); } catch (e) { if (e.code !== 'ENOENT') { console.error('store.json rusak:', e.message); process.exit(1); } }
const persist = () => {
  const tmp = STORE + '.tmp';
  fs.writeFileSync(tmp, JSON.stringify(db), { mode: 0o600 });
  try { fs.copyFileSync(STORE, STORE + '.bak'); } catch {}
  fs.renameSync(tmp, STORE);
};

/* ---------- sesi guru: cookie bertanda tangan HMAC ---------- */
const SECRET_FILE = path.join(DATA_DIR, 'secret');
let SECRET;
try { SECRET = fs.readFileSync(SECRET_FILE, 'utf8').trim(); } catch { SECRET = crypto.randomBytes(32).toString('hex'); fs.writeFileSync(SECRET_FILE, SECRET, { mode: 0o600 }); }
// mengganti kata sandi otomatis mengeluarkan semua sesi lama
const KEY = crypto.createHash('sha256').update(SECRET + '\0' + PASS).digest();
const sign = v => crypto.createHmac('sha256', KEY).update(v).digest('base64url');
const makeSession = () => { const exp = String(Date.now() + SESSION_DAYS * 864e5); return exp + '.' + sign(exp); };
const cookies = req => Object.fromEntries((req.headers.cookie || '').split(';').map(c => c.trim().split('=')).filter(p => p[0]).map(([k, ...v]) => [k, decodeURIComponent(v.join('='))]));
const isGuru = req => {
  const s = cookies(req).guru || '', [exp, mac] = s.split('.');
  if (!exp || !mac || +exp < Date.now()) return false;
  const a = Buffer.from(mac), b = Buffer.from(sign(exp));
  return a.length === b.length && crypto.timingSafeEqual(a, b);
};
const passOk = p => { const a = crypto.createHash('sha256').update(String(p)).digest(), b = crypto.createHash('sha256').update(PASS).digest(); return crypto.timingSafeEqual(a, b); };

/* ---------- batas permintaan per IP ---------- */
const hits = new Map();
const limited = (key, max, windowMs) => {
  const now = Date.now(), h = (hits.get(key) || []).filter(t => now - t < windowMs);
  h.push(now); hits.set(key, h); return h.length > max;
};
setInterval(() => { const now = Date.now(); for (const [k, h] of hits) if (!h.some(t => now - t < 36e5)) hits.delete(k); }, 6e5).unref();
const ipOf = req => (TRUST_PROXY && String(req.headers['x-forwarded-for'] || '').split(',')[0].trim()) || req.socket.remoteAddress || '';

/* ---------- jalur data & aturan akses ---------- */
const SEG = /^[A-Za-z0-9_-]{1,80}$/;
const parsePath = (p, even) => { const s = String(p || '').split('/'); return s.length && s.every(x => SEG.test(x)) && (s.length % 2 === 0) === even ? s : null; };
const CID = /^u_[A-Za-z0-9_-]{20,80}$/;
/*
 * Pengunjung umum (orang tua, tanpa login):
 *   kiriman/<id-perangkat-sendiri>   baca, tulis      (formulir TK/SD & SMP/SMA)
 *   pengaturan/pertanyaan            baca             (daftar pertanyaan wawancara)
 *   jawaban, jawaban2                tambah saja      (hasil wawancara 1 dan 2)
 * Guru (login kata sandi): semua.
 */
const allow = (req, op, segs) => {
  if (isGuru(req)) return true;
  const cid = String(req.headers['x-client-id'] || ''), p = segs.join('/');
  if (segs[0] === 'kiriman' && segs.length === 2) return CID.test(cid) && segs[1] === cid && ['get', 'set', 'update'].includes(op);
  if (p === 'pengaturan/pertanyaan') return op === 'get';
  if (p === 'jawaban' || p === 'jawaban2') return op === 'add';
  return false;
};
const merge = (a, b) => {
  for (const k of Object.keys(b)) {
    if (k === '__proto__' || k === 'constructor' || k === 'prototype') continue;
    const v = b[k];
    if (v && typeof v === 'object' && !Array.isArray(v) && a[k] && typeof a[k] === 'object' && !Array.isArray(a[k])) merge(a[k], v);
    else a[k] = v;
  }
  return a;
};
const clean = v => JSON.parse(JSON.stringify(v));

/* ---------- utilitas HTTP ---------- */
const SEC_HEADERS = { 'X-Content-Type-Options': 'nosniff', 'Referrer-Policy': 'same-origin', 'X-Frame-Options': 'SAMEORIGIN' };
const send = (res, code, body, headers = {}) => {
  const json = typeof body !== 'string' && !Buffer.isBuffer(body);
  res.writeHead(code, { ...SEC_HEADERS, 'Content-Type': json ? 'application/json; charset=utf-8' : 'text/plain; charset=utf-8', 'Cache-Control': 'no-store', ...headers });
  res.end(json ? JSON.stringify(body) : body);
};
const readBody = req => new Promise((ok, bad) => {
  let n = 0; const chunks = [];
  req.on('data', c => { n += c.length; if (n > MAX_BODY) { bad({ status: 413, code: 'too_large' }); req.destroy(); } else chunks.push(c); });
  req.on('end', () => { try { ok(chunks.length ? JSON.parse(Buffer.concat(chunks).toString('utf8')) : null); } catch { bad({ status: 400, code: 'bad_json' }); } });
  req.on('error', () => bad({ status: 400, code: 'bad_request' }));
});
const isObj = v => v && typeof v === 'object' && !Array.isArray(v);

/* ---------- berkas unggahan (KK, akte, pas foto): file terpisah di DATA_DIR/berkas ---------- */
const BERKAS = path.join(DATA_DIR, 'berkas');
const MAX_FILE = 8 * 1024 * 1024;          // 8 MB per berkas (gambar sudah dikecilkan di browser)
const MAX_BERKAS_DIR = 3 * 1024 ** 3;      // batas total folder berkas: 3 GB
const FILE_TYPES = { 'image/jpeg': 'jpg', 'image/png': 'png', 'application/pdf': 'pdf' };
const FILE_MIME = { jpg: 'image/jpeg', png: 'image/png', pdf: 'application/pdf' };
const MAGIC = { jpg: b => b[0] === 0xFF && b[1] === 0xD8 && b[2] === 0xFF, png: b => b.subarray(0, 4).toString('hex') === '89504e47', pdf: b => b.subarray(0, 5).toString() === '%PDF-' };
const FILE_NAME = /^[a-f0-9]{24}\.(jpg|png|pdf)$/;
const KINDS = ['kk', 'akte', 'foto'];
const readRaw = (req, max) => new Promise((ok, bad) => {
  let n = 0; const chunks = [];
  req.on('data', c => { n += c.length; if (n > max) { bad({ status: 413, code: 'too_large' }); req.destroy(); } else chunks.push(c); });
  req.on('end', () => ok(Buffer.concat(chunks)));
  req.on('error', () => bad({ status: 400, code: 'bad_request' }));
});
const berkasBytes = () => { try { return fs.readdirSync(BERKAS).reduce((s, f) => { try { return s + fs.statSync(path.join(BERKAS, f)).size; } catch { return s; } }, 0); } catch { return 0; } };
// berkas yang tidak dipakai formulir mana pun dan sudah lebih dari 7 hari dihapus (mis. unggahan yang tidak jadi disimpan)
const sweepBerkas = () => {
  try {
    const used = JSON.stringify(db), now = Date.now();
    for (const f of fs.readdirSync(BERKAS)) {
      const p = path.join(BERKAS, f);
      if (FILE_NAME.test(f) && now - fs.statSync(p).mtimeMs > 7 * 864e5 && !used.includes(f.slice(0, 24))) fs.unlinkSync(p);
    }
  } catch {}
};
setTimeout(sweepBerkas, 6e4).unref(); setInterval(sweepBerkas, 6 * 36e5).unref();

/* ---------- API ---------- */
const api = async (req, res, url) => {
  const ip = ipOf(req), m = req.method, route = url.pathname;
  // unggah berkas (biner): wajib header X-Client-Id (tidak bisa dikirim dari form situs lain)
  if (route === '/api/berkas' && m === 'POST') {
    const cid = String(req.headers['x-client-id'] || '');
    if (!CID.test(cid)) return send(res, 403, { code: 'permission_denied' });
    if (limited('up:' + ip, 40, 60 * 6e4) || limited('upc:' + cid, 40, 60 * 6e4)) return send(res, 429, { code: 'rate_limited' });
    const ext = FILE_TYPES[String(req.headers['content-type'] || '').split(';')[0].trim()];
    if (!ext || !KINDS.includes(url.searchParams.get('k'))) return send(res, 415, { code: 'bad_type' });
    const buf = await readRaw(req, MAX_FILE);
    if (!buf.length || !MAGIC[ext](buf)) return send(res, 415, { code: 'bad_file' });
    if (berkasBytes() + buf.length > MAX_BERKAS_DIR) return send(res, 507, { code: 'storage_full' });
    fs.mkdirSync(BERKAS, { recursive: true, mode: 0o700 });
    const id = crypto.randomBytes(12).toString('hex');
    fs.writeFileSync(path.join(BERKAS, id + '.' + ext), buf, { mode: 0o600 });
    return send(res, 200, { id, ext, size: buf.length });
  }
  // melihat berkas: hanya guru
  const bf = /^\/api\/berkas\/([a-f0-9]{24}\.(jpg|png|pdf))$/.exec(route);
  if (bf && m === 'GET') {
    if (!isGuru(req)) return send(res, 403, { code: 'permission_denied' });
    return fs.readFile(path.join(BERKAS, bf[1]), (err, buf) => {
      if (err) return send(res, 404, { code: 'not_found' });
      res.writeHead(200, { ...SEC_HEADERS, 'Content-Type': FILE_MIME[bf[2]], 'Content-Disposition': 'inline', 'Cache-Control': 'private, no-store' });
      res.end(buf);
    });
  }
  // hanya terima JSON dari halaman sendiri (melindungi dari form situs lain)
  if (m !== 'GET' && !String(req.headers['content-type'] || '').startsWith('application/json')) return send(res, 415, { code: 'json_only' });
  if (bf && m === 'DELETE') {
    if (!isGuru(req)) return send(res, 403, { code: 'permission_denied' });
    try { fs.unlinkSync(path.join(BERKAS, bf[1])); } catch {}
    return send(res, 200, { ok: true });
  }

  if (route === '/api/me' && m === 'GET') return send(res, 200, { guru: isGuru(req) });
  if (route === '/api/login' && m === 'POST') {
    if (limited('login:' + ip, 10, 15 * 6e4)) return send(res, 429, { code: 'rate_limited' });
    const b = await readBody(req);
    if (!isObj(b) || !passOk(b.password || '')) return send(res, 401, { code: 'wrong_password' });
    const secure = TRUST_PROXY && req.headers['x-forwarded-proto'] === 'https' ? '; Secure' : '';
    return send(res, 200, { ok: true }, { 'Set-Cookie': `guru=${makeSession()}; Path=/; HttpOnly; SameSite=Strict; Max-Age=${SESSION_DAYS * 86400}${secure}` });
  }
  if (route === '/api/logout' && m === 'POST') return send(res, 200, { ok: true }, { 'Set-Cookie': 'guru=; Path=/; HttpOnly; SameSite=Strict; Max-Age=0' });

  if (route === '/api/doc') {
    const segs = parsePath(url.searchParams.get('p'), true); if (!segs) return send(res, 400, { code: 'bad_path' });
    const key = segs.join('/');
    const op = { GET: 'get', PUT: 'set', PATCH: 'update', DELETE: 'delete' }[m];
    if (!op) return send(res, 405, { code: 'method' });
    if (!allow(req, op, segs)) return send(res, 403, { code: 'permission_denied' });
    if (op === 'get') return send(res, 200, key in db ? { exists: true, data: db[key] } : { exists: false });
    if (!isGuru(req) && limited('w:' + ip, 120, 10 * 6e4)) return send(res, 429, { code: 'rate_limited' });
    if (op === 'delete') { delete db[key]; persist(); return send(res, 200, { ok: true }); }
    const b = await readBody(req); if (!isObj(b)) return send(res, 400, { code: 'bad_data' });
    if (op === 'set') db[key] = clean(b);
    else { if (!(key in db)) return send(res, 404, { code: 'not_found' }); merge(db[key], clean(b)); }
    persist(); return send(res, 200, { ok: true });
  }
  /* tanda tangan (gambar base64 yang besar) diambil terpisah, hanya untuk satu formulir yang dibuka */
  if (route === '/api/sig' && m === 'GET') {
    const segs = parsePath(url.searchParams.get('p'), true); if (!segs) return send(res, 400, { code: 'bad_path' });
    if (!allow(req, 'get', segs)) return send(res, 403, { code: 'permission_denied' });
    const d = db[segs.join('/')], e = d && d.entri && d.entri[String(url.searchParams.get('e') || '')];
    return send(res, 200, { sig: (e && typeof e.sig === 'string') ? e.sig : '' });
  }
  if (route === '/api/col') {
    const segs = parsePath(url.searchParams.get('p'), false); if (!segs) return send(res, 400, { code: 'bad_path' });
    const pre = segs.join('/') + '/';
    if (m === 'GET') {
      if (!allow(req, 'list', segs)) return send(res, 403, { code: 'permission_denied' });
      /* daftar kiriman tanpa tanda tangan: cukup tandai hasSig, isi tanda tangan diambil lewat /api/sig */
      const lite = d => { if (!d || !d.entri || typeof d.entri !== 'object') return d; const entri = {}; for (const id of Object.keys(d.entri)) { const { sig, ...rest } = d.entri[id] || {}; entri[id] = { ...rest, hasSig: !!sig }; } return { ...d, entri }; };
      const docs = Object.keys(db).filter(k => k.startsWith(pre) && k.split('/').length === segs.length + 1).map(k => ({ id: k.slice(pre.length), data: segs[0] === 'kiriman' ? lite(db[k]) : db[k] }));
      return send(res, 200, { docs });
    }
    if (m === 'POST') {
      if (!allow(req, 'add', segs)) return send(res, 403, { code: 'permission_denied' });
      if (!isGuru(req) && limited('w:' + ip, 120, 10 * 6e4)) return send(res, 429, { code: 'rate_limited' });
      const b = await readBody(req); if (!isObj(b)) return send(res, 400, { code: 'bad_data' });
      const id = crypto.randomBytes(10).toString('base64url');
      db[pre + id] = clean(b); persist(); return send(res, 200, { id });
    }
    return send(res, 405, { code: 'method' });
  }
  return send(res, 404, { code: 'not_found' });
};

/* ---------- halaman ---------- */
const PAGES = { '/': 'index.html', '/tk-sd': 'formulir.html', '/smp-sma': 'formulir.html', '/guru': 'formulir.html', '/wawancara': 'wawancara.html', '/wawancara2': 'wawancara2.html' };
const TYPES = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript; charset=utf-8', '.css': 'text/css; charset=utf-8', '.png': 'image/png', '.jpg': 'image/jpeg', '.ico': 'image/x-icon' };
const staticFile = (res, rel) => {
  const f = path.join(PUB, rel);
  if (!f.startsWith(PUB + path.sep)) return send(res, 404, 'Tidak ditemukan');
  fs.readFile(f, (err, buf) => {
    if (err) return send(res, 404, 'Halaman tidak ditemukan');
    const html = f.endsWith('.html');
    res.writeHead(200, { ...SEC_HEADERS, 'Content-Type': TYPES[path.extname(f)] || 'application/octet-stream', 'Cache-Control': html ? 'no-cache' : 'public, max-age=86400' });
    res.end(buf);
  });
};

http.createServer(async (req, res) => {
  let url; try { url = new URL(req.url, 'http://x'); } catch { return send(res, 400, 'Bad request'); }
  try {
    if (url.pathname.startsWith('/api/')) return await api(req, res, url);
    if (req.method !== 'GET' && req.method !== 'HEAD') return send(res, 405, 'Method not allowed');
    const p = url.pathname.replace(/\/+$/, '') || '/';
    if (PAGES[p]) return staticFile(res, PAGES[p]);
    if (p.startsWith('/vendor/') || p.startsWith('/img/')) return staticFile(res, p.slice(1));
    return send(res, 404, 'Halaman tidak ditemukan');
  } catch (e) {
    if (e && e.status) return send(res, e.status, { code: e.code });
    console.error(e); send(res, 500, { code: 'server_error' });
  }
}).listen(PORT, HOST, () => console.log(`Formulir berjalan di http://${HOST}:${PORT}`));
