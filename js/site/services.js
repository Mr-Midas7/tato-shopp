// ════════════════════════════════════════════════════════
// SERVICES — load/render the services showcase + booking-form service selector + Services/Parts tab switcher
// ════════════════════════════════════════════════════════

// ── LOAD SERVICES ─────────────────────────────────────
async function loadServices() {
  try {
    const { data, error } = await window.db
      .from('services')
      .select('*')
      .eq('active', true)
      .eq('archived', false)
      .order('category');

    if (error) throw error;
    state.services = data || [];
    state.usingFallbackServices = false;
    renderServices(state.services, 'all');
    renderServiceSelect(state.services, 'all');
  } catch (err) {
    console.error('Failed to load services:', err);
    renderFallbackServices();
  }
}

function renderServices(services, filter) {
  const grid = document.getElementById('servicesGrid');
  const filtered = filter === 'all' ? services : services.filter(s => s.category === filter);

  if (!filtered.length) {
    grid.innerHTML = '<div class="services-loading">No services found.</div>';
    return;
  }

  grid.innerHTML = filtered.map(s => `
    <div class="service-card reveal">
      ${s.image_url
        ? `<img class="service-card-img" src="${s.image_url}" alt="${s.name}" onerror="this.replaceWith(Object.assign(document.createElement('div'),{className:'service-card-icon',textContent:'${s.icon || '🔧'}'}))" />`
        : `<div class="service-card-icon">${s.icon || '🔧'}</div>`}
      <h4>${s.name}</h4>
      <span class="service-price">${formatPrice(s.base_price)}</span>
    </div>
  `).join('');

  grid.querySelectorAll('.reveal').forEach(el => revealObserver.observe(el));
}

function renderServiceSelect(services, filter) {
  const grid = document.getElementById('serviceSelectGrid');
  if (!grid) return;
  const filtered = filter === 'all' ? services : services.filter(s => s.category === filter);

  grid.innerHTML = filtered.map(s => `
    <div class="service-option ${state.selectedServiceId === s.id ? 'selected' : ''}"
      onclick="selectService('${s.id}', '${s.name.replace(/'/g,"\\'")}', '${s.category}', ${s.base_price}, ${s.duration_minutes})">
      <div class="so-name">${s.name}</div>
      <div class="so-price">${formatPrice(s.base_price)}</div>
    </div>
  `).join('');

  if (!filtered.length) {
    grid.innerHTML = '<p style="color:var(--text-muted);grid-column:1/-1;padding:1rem">No services in this category.</p>';
  }
}

function renderFallbackServices() {
  // Fallback with static data if Supabase is not configured
  const fallback = [
    { id: '1', icon: '🔧', category: 'repair', name: 'Full Engine Tune-Up', description: 'Complete engine inspection and optimization.', base_price: 1200, duration_minutes: 120 },
    { id: '2', icon: '🛑', category: 'repair', name: 'Brake System Overhaul', description: 'Brake pads, rotor, and fluid service.', base_price: 800, duration_minutes: 90 },
    { id: '3', icon: '🛢️', category: 'maintenance', name: 'Oil Change & Filter', description: 'Premium synthetic oil change with filter.', base_price: 350, duration_minutes: 30 },
    { id: '4', icon: '⚙️', category: 'maintenance', name: 'Carburetor Cleaning', description: 'Deep clean and calibration for fuel efficiency.', base_price: 500, duration_minutes: 60 },
    { id: '5', icon: '💨', category: 'upgrade', name: 'Exhaust System Upgrade', description: 'Performance exhaust installation.', base_price: 2500, duration_minutes: 150 },
    { id: '6', icon: '💡', category: 'accessories', name: 'LED Lighting Kit', description: 'Full LED conversion installation.', base_price: 1500, duration_minutes: 90 },
  ];
  state.services = fallback;
  state.usingFallbackServices = true;
  renderServices(fallback, 'all');
  renderServiceSelect(fallback, 'all');
}

// Services filter
document.querySelectorAll('[data-filter]').forEach(btn => {
  btn.addEventListener('click', function () {
    document.querySelectorAll('[data-filter]').forEach(b => b.classList.remove('active'));
    this.classList.add('active');
    renderServices(state.services, this.dataset.filter);
  });
});

// Service select category filter
document.addEventListener('click', function (e) {
  const btn = e.target.closest('[data-scat]');
  if (!btn) return;
  btn.closest('.service-select-filter').querySelectorAll('[data-scat]').forEach(b => b.classList.remove('active'));
  btn.classList.add('active');
  renderServiceSelect(state.services, btn.dataset.scat);
});

// ── SELECT SERVICE ────────────────────────────────────
window.selectService = function (id, name, cat, price, duration) {
  state.selectedServiceId = id;
  state.selectedServiceName = name;
  state.selectedServiceCat = cat;
  state.selectedServicePrice = price;
  state.selectedServiceDuration = duration;
  clearError('errService');
  document.querySelectorAll('.service-option').forEach(el => el.classList.remove('selected'));
  event.currentTarget.classList.add('selected');
};

// ── SERVICES / PARTS TAB SWITCHER ──────────────────────
document.querySelectorAll('.sp-tab').forEach(tab => {
  tab.addEventListener('click', function () {
    document.querySelectorAll('.sp-tab').forEach(t => t.classList.remove('active'));
    this.classList.add('active');
    const target = this.dataset.sptab;
    document.querySelectorAll('.sp-panel').forEach(p => {
      p.hidden = p.dataset.sppanel !== target;
    });
  });
});

// Support old #parts deep links / nav "Shop" link jumping straight to the Parts tab
function activateSPTabFromHash() {
  if (location.hash === '#parts') {
    const partsTab = document.querySelector('.sp-tab[data-sptab="parts"]');
    if (partsTab) partsTab.click();
  }
}
window.addEventListener('hashchange', activateSPTabFromHash);
document.addEventListener('DOMContentLoaded', activateSPTabFromHash);

