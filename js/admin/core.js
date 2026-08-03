// ════════════════════════════════════════════════════════
// CORE — auth guard, shared state (S), formatting utils, sidebar/nav, page switching, modal helpers, app init
// ════════════════════════════════════════════════════════

// ═══════════════════════════════════════════════════
// RIDER MOTORPARTS — Admin Dashboard JS
// ═══════════════════════════════════════════════════
'use strict';

// ── AUTH GUARD ──────────────────────────────────────
(async () => {
  const { data: { session } } = await window.db.auth.getSession();
  if (!session) { window.location.href = 'admin-login.html'; return; }
  const email = session.user.email;
  const display = document.getElementById('adminEmailDisplay');
  const avatar = document.querySelector('.admin-avatar');
  if (display) display.textContent = email;
  if (avatar) avatar.textContent = email.charAt(0).toUpperCase();
  initApp();
  startAutoLogout();
})();

// ── AUTO LOGOUT ──────────────────────────────────────
// Logs out when the admin explicitly clicks "View Site" or "Logout".
// NOTE: this used to also sign out on the `pagehide` event to try to
// catch "tab closed", but pagehide fires on ANY page unload — including
// a plain refresh — and there's no reliable browser API that can tell
// "tab closed" apart from "refreshed"/"navigated away". That meant every
// refresh silently signed the admin out, which either bounced them to
// the login page or left the page in a half-authenticated state where
// every Supabase query failed — both looked like "the data disappeared".
// Sessions now persist normally across refresh, same as most apps;
// logout only happens on an explicit action.
function startAutoLogout() {
  // "View Site" link — sign out then go to site
  const viewSiteLink = document.querySelector('.sidebar-link[href="index.html"]');
  if (viewSiteLink) {
    viewSiteLink.addEventListener('click', async (e) => {
      e.preventDefault();
      await window.db.auth.signOut();
      window.location.href = 'index.html';
    });
  }
}

// ── STATE ────────────────────────────────────────────
const S = {
  appointments: [],
  services: [],
  products: [],
  customers: [],
  testimonials: [],
  feedback: [],
  filteredFeedback: [],
  filteredAppts: [],
  filteredCustomers: [],
  mechanics: [],
  filteredMechanics: [],
  dutySchedules: [],
  filteredDuty: [],
  blocks: [],
  filteredBlocks: [],
  loadErrors: [], // populated by initApp() if any Supabase query fails — see renderLoadErrorBanner()
};

// Call this from any load*() function right after a Supabase query:
//   const { data, error } = await window.db.from('x').select('*');
//   reportLoadError('Appointments', error);
function reportLoadError(label, error) {
  if (!error) return;
  console.error(`[${label}] Supabase error:`, error);
  S.loadErrors.push({ label, message: error.message || String(error) });
}

function renderLoadErrorBanner() {
  const banner = document.getElementById('loadErrorBanner');
  const list = document.getElementById('loadErrorList');
  if (!S.loadErrors.length) { banner.classList.add('hidden'); return; }
  list.innerHTML = S.loadErrors.map(e => `<li><strong>${e.label}:</strong> ${e.message}</li>`).join('');
  banner.classList.remove('hidden');
}

// ── UTILS ────────────────────────────────────────────
const fmt = {
  price: p => '₱' + Number(p).toLocaleString('en-PH', { minimumFractionDigits: 2 }),
  date: d => { if (!d) return '—'; const dt = new Date(d + 'T00:00:00'); return dt.toLocaleDateString('en-PH', { month: 'short', day: 'numeric', year: 'numeric' }); },
  time: t => { if (!t) return '—'; const [h,m] = t.split(':'); const hr = parseInt(h); return `${hr%12||12}:${m} ${hr>=12?'PM':'AM'}`; },
  dt: s => s ? new Date(s).toLocaleDateString('en-PH', { month: 'short', day: 'numeric', year: 'numeric' }) : '—',
};

function toast(msg, type = 'success') {
  const el = document.getElementById('adminToast');
  el.textContent = (type === 'success' ? '✅ ' : type === 'error' ? '❌ ' : '⚠️ ') + msg;
  el.className = `admin-toast ${type}`;
  clearTimeout(el._t);
  el._t = setTimeout(() => el.classList.add('hidden'), 3500);
}

function statusBadge(status) {
  const labels = { pending: 'Pending', confirmed: 'Confirmed', in_progress: 'In Progress', completed: 'Completed', cancelled: 'Cancelled' };
  return `<span class="badge badge-${status}">${labels[status] || status}</span>`;
}

// ── SIDEBAR / NAV ────────────────────────────────────
let sidebarOpen = window.innerWidth > 900;

function toggleSidebar() {
  const sb = document.getElementById('sidebar');
  const mw = document.getElementById('mainWrap');
  if (window.innerWidth > 900) {
    sidebarOpen = !sidebarOpen;
    sb.classList.toggle('collapsed', !sidebarOpen);
    mw.classList.toggle('expanded', !sidebarOpen);
  } else {
    sb.classList.toggle('open');
  }
}

document.querySelectorAll('.nav-item:not(.nav-group-header)').forEach(item => {
  item.addEventListener('click', e => {
    e.preventDefault();
    switchPage(item.dataset.page);
    if (window.innerWidth <= 900) document.getElementById('sidebar').classList.remove('open');
  });
});

// ── SHOP SUB-TABS (Services / Parts & Accessories) ────
document.querySelectorAll('.shop-tab').forEach(tab => {
  tab.addEventListener('click', () => {
    document.querySelectorAll('.shop-tab').forEach(t => t.classList.remove('active'));
    tab.classList.add('active');
    const target = tab.dataset.shoptab;
    document.querySelectorAll('.shop-panel').forEach(p => {
      p.hidden = p.dataset.shoppanel !== target;
    });
  });
});

// ── OPERATION MANAGEMENT SUB-TABS (Schedule Blocks / Pit Crew Roster) ──
document.querySelectorAll('.ops-tab').forEach(tab => {
  tab.addEventListener('click', () => {
    document.querySelectorAll('.ops-tab').forEach(t => t.classList.remove('active'));
    tab.classList.add('active');
    const target = tab.dataset.opstab;
    document.querySelectorAll('.ops-panel').forEach(p => {
      p.hidden = p.dataset.opspanel !== target;
    });
  });
});

// ── PRICE MANAGEMENT SUB-TABS (All Prices / Recent Price Changes) ──
// Deep-linkable: the active tab is reflected in the URL hash
// (#pricing-all / #pricing-history), so a link straight to
// "Recent Price Changes" can be shared or bookmarked.
function activatePricingTab(target) {
  const tab = document.querySelector(`.pricing-tab[data-pricingtab="${target}"]`);
  if (!tab) return;
  document.querySelectorAll('.pricing-tab').forEach(t => t.classList.remove('active'));
  tab.classList.add('active');
  document.querySelectorAll('.pricing-panel').forEach(p => {
    p.hidden = p.dataset.pricingpanel !== target;
  });
}

document.querySelectorAll('.pricing-tab').forEach(tab => {
  tab.addEventListener('click', () => {
    const target = tab.dataset.pricingtab;
    activatePricingTab(target);
    history.replaceState(null, '', `#pricing-${target}`);
  });
});

// Land on the right tab (and page) when opened via a #pricing-all /
// #pricing-history link, including switching to it from elsewhere.
function applyPricingHash() {
  const match = location.hash.match(/^#pricing-(all|history)$/);
  if (!match) return;
  switchPage('pricing');
  activatePricingTab(match[1]);
}
window.addEventListener('hashchange', applyPricingHash);
document.addEventListener('DOMContentLoaded', applyPricingHash);



function switchPage(page) {
  document.querySelectorAll('.page').forEach(p => p.classList.remove('active'));
  document.querySelectorAll('.nav-item').forEach(n => n.classList.remove('active'));
  document.querySelectorAll('.nav-subitem').forEach(n => n.classList.remove('active'));
  document.getElementById(`page-${page}`).classList.add('active');

  // Handle nav-item vs nav-subitem active state
  const navItem = document.querySelector(`.nav-item[data-page="${page}"]`);
  if (navItem) {
    navItem.classList.add('active');
  } else {
    const subItem = document.querySelector(`.nav-subitem[data-page="${page}"]`);
    if (subItem) {
      subItem.classList.add('active');
      // Open the parent group
      const group = subItem.closest('.nav-group');
      if (group) group.classList.add('open');
    }
  }

  document.getElementById('topbarTitle').textContent = page === 'pricing' ? 'Price Management' : page.charAt(0).toUpperCase() + page.slice(1);
  if (page === 'appointments') renderAppointments();
  if (page === 'shop') { renderServices(); renderProducts(); }
  if (page === 'pricing') { renderPricingTable(); loadPriceHistory(); }
  if (page === 'customers') renderCustomers();
  if (page === 'schedule') { renderBlocks(); renderCalendar(); renderMechanics(); renderDutySchedule(); }
  if (page === 'reports') { renderReports(reportsState.period); }
}

async function doLogout() {
  await window.db.auth.signOut();
  window.location.href = 'admin-login.html';
}

// ── INIT ─────────────────────────────────────────────
async function initApp() {
  S.loadErrors = [];
  await Promise.all([
    loadAppointments(),
    loadServices(),
    loadProducts(),
    loadBlocks(),
    loadMechanics(),
    loadDutySchedules(),
  ]);
  renderLoadErrorBanner();
  buildDashboard();
  initCalendar();
  initNotifications();
  refreshArchiveCount();
}

// ── MODAL ─────────────────────────────────────────────
function openModal() { document.getElementById('modalOverlay').classList.add('open'); }
function closeModal(e) {
  if (e && e.target !== document.getElementById('modalOverlay')) return;
  document.getElementById('modalOverlay').classList.remove('open');
}
document.addEventListener('keydown', e => { if (e.key === 'Escape') document.getElementById('modalOverlay').classList.remove('open'); });

