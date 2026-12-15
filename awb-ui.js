// awb-ui.js — kerangka tampilan bersama (app bar, menu bawah, pengaturan, toast, banner, update, pasang aplikasi). Tidak mengubah logika data tiap halaman.
(function () {
  const $ = s => document.querySelector(s);
  const file = (location.pathname.split('/').pop() || 'index.html').toLowerCase();
  const TITLES = { 'index.html': 'IPM AWB', 'monitoring.html': 'Monitoring HPT', 'pestisida.html': 'Pestisida', 'suhu.html': 'Suhu & Kelembapan', 'cm.html': 'Cyclamen Mite', 'analisis.html': 'Analisis IPM', 'presentasi.html': 'Presentasi Mingguan', 'laporan.html': 'Laporan Manajemen' };
  const svg = p => '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">' + p + '</svg>';
  const NAV = [
    ['index.html', 'Beranda', '<path d="M3 11 12 3l9 8v9a1 1 0 0 1-1 1h-5v-6H9v6H4a1 1 0 0 1-1-1z"/>'],
    ['monitoring.html', 'HPT', '<path d="M12 21c-4.5-2-7-5.5-7-9.5C5 8 8 6 12 8c4-2 7 0 7 3.5 0 4-2.5 7.5-7 9.5z"/>'],
    ['suhu.html', 'Suhu', '<path d="M14 14.8V5a2 2 0 0 0-4 0v9.8a4 4 0 1 0 4 0z"/>'],
    ['pestisida.html', 'Pestisida', '<path d="M9 3h6M10 3v6l-5 9a2 2 0 0 0 2 3h10a2 2 0 0 0 2-3l-5-9V3"/>']];
  const MORE = [
    ['cm.html', 'Cyclamen Mite', 'Penyebaran & tindakan per BAY', '<circle cx="12" cy="12" r="9"/><path d="M12 8v4M12 16h.01"/>'],
    ['analisis.html', 'Analisis IPM', 'Korelasi & efektivitas', '<path d="M4 20V10M10 20V4M16 20v-7M22 20H2"/>'],
    ['presentasi.html', 'Presentasi Mingguan', 'Slide otomatis & unduh PPTX', '<rect x="3" y="4" width="18" height="12" rx="2"/><path d="M8 20h8M12 16v4"/>'],
    ['laporan.html', 'Laporan Manajemen', 'Ringkasan siap kirim ke WA', '<path d="M14 3H7a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h10a2 2 0 0 0 2-3V8z"/><path d="M14 3v5h5M9 13h6M9 17h4"/>']];
  const inMore = MORE.some(m => m[0] === file);

  // ---- toast & banner ----
  const tbox = document.createElement('div'); tbox.className = 'awb-toasts'; document.body.appendChild(tbox);
  const bbox = document.createElement('div'); bbox.className = 'awb-banners'; document.body.appendChild(bbox);
  function toast(title, msg, type, dur) {
    const t = document.createElement('div'); t.className = 'awb-toast ' + (type || 'success');
    const b = document.createElement('div'); const h = document.createElement('b'); h.textContent = title; b.appendChild(h);
    if (msg) { const s = document.createElement('span'); s.textContent = msg; b.appendChild(s); }
    t.appendChild(b); tbox.appendChild(t);
    if (dur !== 0) setTimeout(() => t.remove(), dur || 3500);
    return t;
  }
  function hideBanner(id) { const e = document.getElementById('awb-b-' + id); if (e) e.remove(); }
  function banner(o) {
    hideBanner(o.id);
    const e = document.createElement('div'); e.className = 'awb-banner'; e.id = 'awb-b-' + o.id;
    const i = document.createElement('div'); i.className = 'bi'; i.textContent = o.icon || '🔔';
    const b = document.createElement('div'); b.className = 'bb';
    const h = document.createElement('b'); h.textContent = o.title; b.appendChild(h);
    if (o.message) { const s = document.createElement('span'); s.textContent = o.message; b.appendChild(s); }
    e.append(i, b);
    if (o.action) { const a = document.createElement('button'); a.className = 'ba'; a.textContent = o.action; a.onclick = () => o.onAction && o.onAction(); e.appendChild(a); }
    const x = document.createElement('button'); x.className = 'bx'; x.setAttribute('aria-label', 'Tutup'); x.textContent = '✕';
    x.onclick = () => { hideBanner(o.id); o.onClose && o.onClose(); }; e.appendChild(x);
    bbox.appendChild(e);
  }

  // ---- app bar ----
  const old = $('.app-header') || $('body > header') || ($('.hbtn') && $('.hbtn').parentElement);
  const actions = $('.header-actions') || $('.hbtn');
  const auth = $('#authStatus');
  const bar = document.createElement('header'); bar.className = 'awb-bar';
  bar.innerHTML = '<img src="./icon-192.png" alt=""><h1></h1><i class="awb-dot" id="awbDot" role="status"></i><button class="awb-ib" id="awbMenu" aria-label="Pengaturan">' + svg('<circle cx="12" cy="5" r="1.6" fill="currentColor"/><circle cx="12" cy="12" r="1.6" fill="currentColor"/><circle cx="12" cy="19" r="1.6" fill="currentColor"/>') + '</button>';
  bar.querySelector('h1').textContent = TITLES[file] || document.title;
  document.body.insertBefore(bar, document.body.firstChild);

  // ---- sheet pengaturan (tombol Connect/Sync lama dipindah ke sini, id & handler tetap) ----
  const oldVer = document.getElementById('app-version-label'); if (oldVer) oldVer.remove();
  const sheet = (id, html) => { const s = document.createElement('div'); s.className = 'awb-sheet'; s.id = id; s.innerHTML = '<div class="awb-bd"></div><div class="awb-panel" role="dialog"><div class="awb-grab"></div>' + html + '</div>'; s.querySelector('.awb-bd').onclick = () => s.classList.remove('show'); document.body.appendChild(s); return s; };
  const sSet = sheet('awb-settings', '<h2>Pengaturan</h2><div class="awb-info"><span class="awb-conn" id="awbConn">🟢 Online</span></div><div class="awb-actions" id="awbActions"></div><div class="awb-foot" id="app-version-label"></div>');
  const box = $('#awbActions');
  if (auth) { auth.classList.remove('awb-old'); $('.awb-info').appendChild(auth); }
  if (actions) { const a = actions.querySelector('a'); if (a) a.remove(); box.appendChild(actions); }
  const ub = document.createElement('button'); ub.id = 'updateBtn'; ub.textContent = '🔄 Update'; ub.onclick = () => window.manualUpdate && manualUpdate(); box.appendChild(ub);
  if (old && !old.contains(bar)) old.classList.add('awb-old');
  $('#awbMenu').onclick = () => sSet.classList.add('show');

  // ---- menu bawah + Lainnya ----
  const sMore = sheet('awb-more', '<h2>Menu lainnya</h2>' + MORE.map(m => '<a class="awb-menu" href="./' + m[0] + '"><span class="awb-mi">' + svg(m[3]) + '</span><span><h3>' + m[1] + '</h3><p>' + m[2] + '</p></span></a>').join(''));
  const nav = document.createElement('nav'); nav.className = 'awb-nav'; nav.setAttribute('aria-label', 'Navigasi utama');
  nav.innerHTML = NAV.map(n => '<a href="./' + n[0] + '" class="' + (n[0] === file ? 'on' : '') + '"><span class="awb-pill">' + svg(n[2]) + '</span>' + n[1] + '</a>').join('') + '<button class="' + (inMore ? 'on' : '') + '" id="awbMore"><span class="awb-pill">' + svg('<circle cx="5" cy="12" r="1.6" fill="currentColor"/><circle cx="12" cy="12" r="1.6" fill="currentColor"/><circle cx="19" cy="12" r="1.6" fill="currentColor"/>') + '</span>Lainnya</button>';
  document.body.appendChild(nav);
  $('#awbMore').onclick = () => sMore.classList.add('show');
  document.addEventListener('keydown', e => { if (e.key === 'Escape') document.querySelectorAll('.awb-sheet.show').forEach(s => s.classList.remove('show')); });

  // ---- status online/offline ----
  function net() {
    const on = navigator.onLine, c = $('#awbConn');
    c.textContent = on ? '🟢 Online' : '🔴 Offline — data disimpan lokal'; c.classList.toggle('off', !on);
    const d = $('#awbDot'); d.className = 'awb-dot ' + (on ? 'ok' : 'error'); d.title = on ? 'Online' : 'Offline';
  }
  window.addEventListener('online', () => { net(); toast('Kembali online', 'Koneksi tersambung lagi.', 'success', 2500); });
  window.addEventListener('offline', () => { net(); toast('Sedang offline', 'Data tetap tersimpan di HP.', 'error', 3500); });
  net();

  // ---- update tersedia ----
  const CLOSED = 'awb_update_banner_closed';
  function update(remote) {
    const ver = remote && remote.version || '';
    ub.classList.add('available'); ub.textContent = '🆕 Perbarui ke v' + ver; ub.title = remote && remote.notes || '';
    $('#awbMenu').classList.add('has-update');
    let closed = ''; try { closed = sessionStorage.getItem(CLOSED) || ''; } catch (e) { }
    if (closed === ver || document.getElementById('awb-b-update')) return;
    banner({ id: 'update', icon: '🆕', title: 'Update tersedia', message: 'Versi ' + ver + ' siap dipakai. Ketuk Perbarui untuk memasangnya.', action: 'Perbarui', onAction: () => { hideBanner('update'); window.manualUpdate && manualUpdate(); }, onClose: () => { try { sessionStorage.setItem(CLOSED, ver); } catch (e) { } } });
  }
  function clearUpdate() { ub.classList.remove('available'); ub.textContent = '🔄 Update'; $('#awbMenu').classList.remove('has-update'); hideBanner('update'); }

  // ---- pasang aplikasi ----
  let dp = null;
  window.addEventListener('beforeinstallprompt', e => {
    e.preventDefault(); dp = e;
    banner({ id: 'install', icon: '⬇️', title: 'Pasang aplikasi', message: 'Buka lebih cepat dari layar utama HP.', action: 'Pasang', onAction: async () => { hideBanner('install'); if (!dp) return; dp.prompt(); await dp.userChoice; dp = null; } });
  });
  window.addEventListener('appinstalled', () => hideBanner('install'));

  window.AWB = { toast, banner, hideBanner, update, clearUpdate };
})();
