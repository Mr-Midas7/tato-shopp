// ════════════════════════════════════════════════════════
// CORE — state, formatting utilities, toast/loading/error helpers, navbar scroll + burger menu, scroll-reveal observer
// ════════════════════════════════════════════════════════

// ═══════════════════════════════════════════════════════
// RIDER MOTORPARTS — Main Application Script
// ═══════════════════════════════════════════════════════

'use strict';

// ── STATE ──────────────────────────────────────────────
const state = {
  currentStep: 1,
  selectedServiceId: null,
  selectedServiceName: null,
  selectedServiceCat: null,
  selectedServicePrice: null,
  selectedServiceDuration: null,
  services: [],
  products: [],
  usingFallbackServices: false, // true only when Supabase couldn't be reached and static demo data is shown
};

// ── UTILITY ────────────────────────────────────────────
function formatPrice(p) {
  return '₱' + Number(p).toLocaleString('en-PH', { minimumFractionDigits: 2 });
}

function formatDate(d) {
  if (!d) return '';
  const date = new Date(d + 'T00:00:00');
  return date.toLocaleDateString('en-PH', { weekday: 'long', year: 'numeric', month: 'long', day: 'numeric' });
}

function formatTime(t) {
  if (!t) return '';
  const [h, m] = t.split(':');
  const hr = parseInt(h);
  const ampm = hr >= 12 ? 'PM' : 'AM';
  const hr12 = hr % 12 || 12;
  return `${hr12}:${m} ${ampm}`;
}

function showToast(msg, type = 'success', duration = 4000) {
  const t = document.getElementById('toast');
  t.textContent = msg;
  t.className = `toast ${type}`;
  setTimeout(() => { t.classList.add('hidden'); }, duration);
}

function setLoading(btnId, spinnerId, loading) {
  const btn = document.getElementById(btnId);
  const sp = document.getElementById(spinnerId);
  if (btn) btn.disabled = loading;
  if (sp) sp.classList.toggle('hidden', !loading);
}

function clearError(id) {
  const el = document.getElementById(id);
  if (el) el.textContent = '';
}

function setError(id, msg) {
  const el = document.getElementById(id);
  if (el) el.textContent = msg;
}

// ── LOADER ────────────────────────────────────────────
window.addEventListener('load', () => {
  setTimeout(() => {
    document.getElementById('loader').classList.add('done');
  }, 2000);
});

// ── NAVBAR ────────────────────────────────────────────
window.addEventListener('scroll', () => {
  const nav = document.getElementById('navbar');
  nav.classList.toggle('scrolled', window.scrollY > 60);
});

document.getElementById('navBurger').addEventListener('click', () => {
  document.getElementById('navMobile').classList.toggle('open');
});

// Close mobile menu on link click
document.querySelectorAll('.nav-mobile a').forEach(a => {
  a.addEventListener('click', () => {
    document.getElementById('navMobile').classList.remove('open');
  });
});

// ── REVEAL ON SCROLL ──────────────────────────────────
const revealObserver = new IntersectionObserver((entries) => {
  entries.forEach(e => {
    if (e.isIntersecting) {
      e.target.classList.add('visible');
      revealObserver.unobserve(e.target);
    }
  });
}, { threshold: 0.1 });

