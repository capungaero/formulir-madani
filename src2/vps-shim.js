{
/* Jembatan versi VPS: menyediakan window.claude.use('db' | 'user') yang memakai API server sendiri. */
const cid = (() => {
  let v = null; try { v = localStorage.getItem('cid'); } catch {}
  if (!v || !/^u_[A-Za-z0-9_-]{20,80}$/.test(v)) {
    const b = new Uint8Array(18); crypto.getRandomValues(b);
    v = 'u_' + btoa(String.fromCharCode(...b)).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
    try { localStorage.setItem('cid', v); } catch {}
  }
  return v;
})();
const call = async (method, url, body) => {
  const r = await fetch(url, { method, credentials: 'same-origin', headers: { 'Content-Type': 'application/json', 'X-Client-Id': cid }, body: body === undefined ? undefined : JSON.stringify(body) });
  let j = null; try { j = await r.json(); } catch {}
  if (!r.ok) throw { code: (j && j.code) || ('http_' + r.status), message: 'Server menjawab ' + r.status };
  return j;
};
const meP = call('GET', '/api/me').catch(() => ({ guru: false }));
const listeners = new Set();
const bump = () => listeners.forEach(f => f());
const docSnap = (p, j) => ({ id: p.split('/').pop(), exists: !!j.exists, data: () => j.exists ? j.data : undefined });
const poll = (fn, next, err) => {
  let stop = false, t = null, last;
  const sig = v => JSON.stringify(v.docs ? v.docs.map(d => [d.id, d.data()]) : [v.exists, v.data()]);
  const run = async () => {
    clearTimeout(t); if (stop) return;
    try { const v = await fn(), k = sig(v); if (k !== last) { last = k; next(v); } } catch (e) { if (err) err(e); }
    if (!stop) t = setTimeout(run, (await meP).guru ? 15000 : 60000);
  };
  listeners.add(run); run();
  return () => { stop = true; clearTimeout(t); listeners.delete(run); };
};
const doc = p => {
  const u = '/api/doc?p=' + encodeURIComponent(p);
  return {
    id: p.split('/').pop(),
    get: async () => docSnap(p, await call('GET', u)),
    set: async d => { await call('PUT', u, d); bump(); },
    update: async d => { await call('PATCH', u, d); bump(); },
    delete: async () => { await call('DELETE', u, {}); bump(); },
    onSnapshot: (next, err) => poll(async () => docSnap(p, await call('GET', u)), next, err)
  };
};
const collection = c => {
  const u = '/api/col?p=' + encodeURIComponent(c);
  const list = async () => { const j = await call('GET', u); const docs = j.docs.map(d => ({ id: d.id, exists: true, data: () => d.data })); return { docs, size: docs.length, empty: !docs.length }; };
  return {
    doc: id => doc(c + '/' + id),
    add: async d => { const j = await call('POST', u, d); bump(); return doc(c + '/' + j.id); },
    get: list,
    onSnapshot: (next, err) => poll(list, next, err)
  };
};
const db = { doc, collection };
const user = { canEdit: async () => !!(await meP).guru, can: async () => true, id: async () => cid, isOwner: async () => !!(await meP).guru };
window.claude = { use: async n => ({ db, user })[n] || null };
const upload = async (kind, blob) => {
  const r = await fetch('/api/berkas?k=' + encodeURIComponent(kind), { method: 'POST', credentials: 'same-origin', headers: { 'Content-Type': blob.type, 'X-Client-Id': cid }, body: blob });
  let j = null; try { j = await r.json(); } catch {}
  if (!r.ok) throw { code: (j && j.code) || ('http_' + r.status), message: 'Server menjawab ' + r.status };
  return j;
};
window.VPS = { meP, call, upload };
}
