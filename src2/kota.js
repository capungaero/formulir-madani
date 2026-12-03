{
/* Saran Kota/Kabupaten: ketik sebagian nama, pilih, Provinsi terisi otomatis. Data: window.KOTA = [[nama, idxProv]], window.PROV = [...] */
const { $ } = W;
const L = (window.KOTA || []).map(([n, p]) => {
  const low = n.toLowerCase(), base = low.replace(/^(kabupaten|kota) /, '');
  return { n, p: window.PROV[p], low, base, words: low.split(/[\s-]+/) };
});
const norm = q => q.toLowerCase().replace(/\s+/g, ' ').trim().replace(/^kab\.?\s*/, 'kabupaten ').replace(/^kab(upaten)?$/, 'kabupaten');
const find = raw => {
  const q = norm(raw); if (!q) return [];
  const out = [];
  for (const c of L) {
    const s = c.base.startsWith(q) || c.low.startsWith(q) ? 0 : c.words.some(w => w.startsWith(q)) ? 1 : c.low.includes(q) ? 2 : -1;
    if (s >= 0) out.push([s, c]);
  }
  return out.sort((a, b) => a[0] - b[0] || a[1].base.localeCompare(b[1].base) || b[1].low.localeCompare(a[1].low)).slice(0, 8).map(x => x[1]);
};
let act = -1, cur = [], skip = false;
const box = t => document.getElementById('sg_' + t.dataset.k);
const hide = t => { const b = box(t); if (b) { b.hidden = true; b.innerHTML = ''; } t.setAttribute('aria-expanded', 'false'); t.removeAttribute('aria-activedescendant'); act = -1; cur = []; };
const show = t => {
  const b = box(t); if (!b) return;
  cur = find(t.value); act = -1;
  if (!cur.length || (cur.length === 1 && cur[0].n === t.value)) return hide(t);
  b.innerHTML = cur.map((c, i) => `<div class="sgi" role="option" id="sgo_${t.dataset.k}_${i}" data-i="${i}" aria-selected="false"><b>${W.esc(c.n)}</b><span>${W.esc(c.p)}</span></div>`).join('');
  b.hidden = false; t.setAttribute('aria-expanded', 'true');
};
const mark = t => { const b = box(t); b.querySelectorAll('.sgi').forEach((x, i) => { x.classList.toggle('on', i === act); x.setAttribute('aria-selected', i === act); }); if (act >= 0) { t.setAttribute('aria-activedescendant', 'sgo_' + t.dataset.k + '_' + act); b.children[act].scrollIntoView({ block: 'nearest' }); } };
const setVal = (el, v) => { if (!el) return; el.value = v; skip = true; el.dispatchEvent(new Event('input', { bubbles: true })); skip = false; };
const fillProv = (t, prov) => setVal(document.getElementById('i_' + t.dataset.city), prov);
const pick = (t, c) => { setVal(t, c.n); fillProv(t, c.p); hide(t); };

document.addEventListener('input', e => { const t = e.target; if (!skip && t.dataset && t.dataset.city) show(t); });
document.addEventListener('focusin', e => { const t = e.target; if (t.dataset && t.dataset.city && t.value) show(t); });
document.addEventListener('focusout', e => {
  const t = e.target; if (!(t.dataset && t.dataset.city)) return;
  hide(t);
  /* diketik penuh tanpa memilih: isi provinsi bila namanya jelas */
  const q = norm(t.value); if (!q) return;
  const ex = L.filter(c => c.low === q || c.base === q);
  if (ex.length && ex.every(c => c.p === ex[0].p)) { if (ex.length === 1) setVal(t, ex[0].n); fillProv(t, ex[0].p); }
});
document.addEventListener('keydown', e => {
  const t = e.target; if (!(t.dataset && t.dataset.city)) return;
  const b = box(t); if (!b || b.hidden) { if (e.key === 'ArrowDown') { show(t); e.preventDefault(); } return; }
  if (e.key === 'ArrowDown') { act = Math.min(cur.length - 1, act + 1); mark(t); e.preventDefault(); }
  else if (e.key === 'ArrowUp') { act = Math.max(0, act - 1); mark(t); e.preventDefault(); }
  else if (e.key === 'Enter' && act >= 0) { pick(t, cur[act]); e.preventDefault(); }
  else if (e.key === 'Escape') { hide(t); e.preventDefault(); }
});
/* mousedown dicegah agar kolom tidak kehilangan fokus; pilihan diambil saat click (aman untuk geser di HP) */
document.addEventListener('mousedown', e => { if (e.target.closest('.sgi')) e.preventDefault(); });
document.addEventListener('click', e => {
  const it = e.target.closest('.sgi'); if (!it) return;
  const t = document.getElementById('i_' + it.parentElement.id.slice(3));
  if (t && cur[+it.dataset.i]) pick(t, cur[+it.dataset.i]);
});
}
