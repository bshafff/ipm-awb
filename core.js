// core.js — Welcome, Auto-Connect, Auto-Update
const DEFAULT_URLS = {
  hpt:       'https://script.google.com/macros/s/AKfycbyOtfKILBzOP_i7w9kTj0-tsJEQmhkW_tnmpF0MMdnRTlDDEctQ12uejKjR8Sbw0j4WTw/exec',
  pestisida: 'https://script.google.com/macros/s/AKfycbwrRcfT2V7qp_1oso5QTkgl6F6uin5M5_iVpUXa3YrjdB_3kdu65WwNWCafMBB7viTL/exec',
  suhu:      'https://script.google.com/macros/s/AKfycbyW08j2iJn5ItmSJYj2oIENl_RhCVkwXtbMih3k7WQYUd2IMRhRY_vd7NSv0g7agZo5BA/exec'
};

const APP_VERSION_KEY = 'ipm_awb_app_version_v1';
const WELCOMED_KEY    = 'ipm_awb_welcomed_v1';

// AUTO-INJECT: URL Apps Script dari DEFAULT_URLS di atas jadi sumber utama.
// - Perangkat baru: otomatis terisi.
// - Key di FORCE_FROM_CORE: kalau URL di core.js diganti, semua perangkat ikut pindah
//   ke URL baru saat core.js terbaru termuat (tidak perlu Putuskan/Connect manual lagi).
// - Key lain: hanya diisi kalau masih kosong (URL manual di perangkat tidak ditimpa).
const FORCE_FROM_CORE = ['pestisida', 'suhu'];
const URL_SIG_PREFIX  = 'ipm_awb_urlsig_';

function injectUrl(name, storageKey, authKey) {
  const def = DEFAULT_URLS[name];
  if (!def) return;
  const forced = FORCE_FROM_CORE.indexOf(name) >= 0;
  const sigKey = URL_SIG_PREFIX + name;
  const stale  = forced && localStorage.getItem(sigKey) !== def;
  if (stale || !localStorage.getItem(storageKey)) {
    localStorage.setItem(storageKey, def);
    if (authKey) localStorage.setItem(authKey, 'true');
  }
  if (forced) localStorage.setItem(sigKey, def);
}

function autoInjectUrls() {
  injectUrl('hpt',       'hpt_script_url',       'hpt_auth');
  injectUrl('pestisida', 'pestisida_script_url', 'pestisida_auth');
  injectUrl('suhu',      'suhu_url');
}

function isWelcomed() { return localStorage.getItem(WELCOMED_KEY) === '1'; }
function markWelcomed() { localStorage.setItem(WELCOMED_KEY, '1'); }

function showWelcomeScreen() {
  const ws = document.getElementById('welcome-screen');
  if (ws) ws.style.display = 'flex';
  const ah = document.getElementById('app-header');
  if (ah) ah.style.display = 'none';
  const ac = document.getElementById('app-container');
  if (ac) ac.style.display = 'none';
}
function showAppScreen() {
  const ws = document.getElementById('welcome-screen');
  if (ws) ws.style.display = 'none';
  const ah = document.getElementById('app-header');
  if (ah) ah.style.display = '';
  const ac = document.getElementById('app-container');
  if (ac) ac.style.display = '';
}
async function welcomeConnect() {
  const btn = document.getElementById('welcome-btn');
  if (btn) { btn.disabled = true; btn.textContent = '⏳ Menyambungkan...'; }
  markWelcomed();
  autoInjectUrls();
  showAppScreen();
}

// ========== UPDATE (banner + toast, tampilan ada di awb-ui.js) ==========
async function checkVersion(silent) {
  try {
    const res = await fetch('./version.json?t=' + Date.now(), { cache: 'no-store' });
    if (!res.ok) return 'error';
    const remote = await res.json();
    const localVer = localStorage.getItem(APP_VERSION_KEY);
    const labelEl = document.getElementById('app-version-label');
    if (labelEl) labelEl.textContent = 'v' + (localVer || remote.version || '?') + (remote.released ? ' · ' + remote.released : '');
    if (!localVer) { localStorage.setItem(APP_VERSION_KEY, remote.version); return 'first'; }
    if (localVer === remote.version) { window.AWB && AWB.clearUpdate(); return 'latest'; }
    window.AWB && AWB.update(remote);
    return remote.version;
  } catch (e) { return 'error'; }
}

async function performHardReset(newVersion) {
  if (newVersion) localStorage.setItem(APP_VERSION_KEY, newVersion);
  try { const regs = await navigator.serviceWorker.getRegistrations(); await Promise.all(regs.map(r => r.unregister())); } catch (e) {}
  try { const keys = await caches.keys(); await Promise.all(keys.map(k => caches.delete(k))); } catch (e) {}
  setTimeout(() => { location.replace(location.pathname + '?v=' + Date.now()); }, 800);
}

async function manualUpdate() {
  const btn = document.getElementById('updateBtn');
  if (btn) { btn.disabled = true; btn.textContent = '⏳ Cek...'; }
  window.AWB && AWB.toast('Memeriksa update...', '', 'loading', 2000);
  try {
    const res = await fetch('./version.json?t=' + Date.now(), { cache: 'no-store' });
    if (!res.ok) throw new Error('version.json tidak ditemukan');
    const remote = await res.json();
    const localVer = localStorage.getItem(APP_VERSION_KEY);
    if (!localVer || localVer === remote.version) {
      if (!localVer) localStorage.setItem(APP_VERSION_KEY, remote.version);
      window.AWB && (AWB.clearUpdate(), AWB.toast('Sudah versi terbaru', 'v' + remote.version, 'success', 3000));
      if (btn) btn.disabled = false;
      return;
    }
    window.AWB && AWB.toast('Update ke v' + remote.version, 'Memperbarui aplikasi...', 'update', 4000);
    await performHardReset(remote.version);
  } catch (e) {
    window.AWB && AWB.toast('Gagal cek update', e.message, 'error', 4000);
    if (btn) { btn.disabled = false; btn.textContent = '🔄 Update'; }
  }
}

document.addEventListener('visibilitychange', () => { if (document.visibilityState === 'visible') checkVersion(true); });

if ('serviceWorker' in navigator) {
  navigator.serviceWorker.register('./service-worker.js').catch(err => console.warn('SW gagal:', err));
}

window.addEventListener('online', () => {
  window.dispatchEvent(new Event('app-online'));
  checkVersion(true);
});

// EKSEKUSI LANGSUNG SAAT FILE DIBACA (Jangan tunggu DOMContentLoaded)
autoInjectUrls();

document.addEventListener('DOMContentLoaded', () => {
  checkVersion(true);
  setInterval(() => checkVersion(true), 30 * 60 * 1000);

  if (document.getElementById('welcome-screen')) {
    if (isWelcomed()) showAppScreen();
    else showWelcomeScreen();
  }
});
