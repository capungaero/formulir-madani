{
/* Tombol "Masuk guru" / "Keluar" di bagian ungu (versi VPS). */
const adm = document.querySelector('.band .adm');
if (adm) {
  if (location.pathname.replace(/\/+$/, '')) {
    const h = document.createElement('a');
    h.href = '/'; h.className = 'bbtn'; h.textContent = '‹ Beranda';
    h.style.cssText = 'display:inline-flex;align-items:center;text-decoration:none';
    adm.prepend(h);
  }
  const b = document.createElement('button');
  b.type = 'button'; b.className = 'bbtn'; b.textContent = 'Masuk guru';
  adm.appendChild(b);
  VPS.meP.then(me => {
    if (me.guru) {
      b.textContent = 'Keluar (guru)';
      b.onclick = async () => { b.disabled = true; try { await VPS.call('POST', '/api/logout', {}); } catch {} location.reload(); };
    } else b.onclick = () => {
      const ov = W.modal(`<h2>Masuk sebagai guru</h2><p class="subt">Masukkan kata sandi guru untuk melihat dan memeriksa hasil isian.</p>
        <form id="lgf"><label class="l" for="lgp" style="display:block;font-weight:650;margin:0 0 6px">Kata sandi</label>
        <input class="inp" id="lgp" type="password" autocomplete="current-password" required>
        <div class="status" id="lgm" role="status" aria-live="polite"></div>
        <div class="row" style="margin-top:12px"><button class="btn" type="submit" id="lgb">Masuk</button><button class="btn ghost" type="button" data-close>Batal</button></div></form>`);
      const f = ov.querySelector('#lgf'), m = ov.querySelector('#lgm');
      ov.querySelector('#lgp').focus();
      f.onsubmit = async e => {
        e.preventDefault(); const btn = ov.querySelector('#lgb'); btn.disabled = true; m.textContent = ''; m.className = 'status';
        try { await VPS.call('POST', '/api/login', { password: ov.querySelector('#lgp').value }); location.reload(); }
        catch (err) { m.textContent = err.code === 'rate_limited' ? 'Terlalu banyak percobaan. Coba lagi 15 menit lagi.' : err.code === 'wrong_password' ? 'Kata sandi salah.' : 'Gagal masuk (' + err.code + ').'; m.className = 'status err'; btn.disabled = false; }
      };
    };
  });
}
}
