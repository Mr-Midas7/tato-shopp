// ════════════════════════════════════════════════════════
// PRODUCTS — load/render the parts & accessories showcase
// ════════════════════════════════════════════════════════

// ── LOAD PRODUCTS ─────────────────────────────────────
async function loadProducts() {
  try {
    const { data, error } = await window.db
      .from('products')
      .select('*')
      .eq('archived', false)
      .order('featured', { ascending: false });

    if (error) throw error;
    state.products = data || [];
    renderProducts(state.products, 'all');
  } catch (err) {
    console.error('Failed to load products:', err);
    renderFallbackProducts();
  }
}

function renderProducts(products, filter) {
  const grid = document.getElementById('productsGrid');
  const filtered = filter === 'all' ? products : products.filter(p => p.category === filter);

  if (!filtered.length) {
    grid.innerHTML = '<div class="services-loading">No products found.</div>';
    return;
  }

  grid.innerHTML = filtered.map(p => `
    <div class="product-card reveal" style="position:relative">
      ${p.featured ? '<span class="featured-badge">★ FEATURED</span>' : ''}
      <div class="product-img">
        ${p.image_url
          ? `<img src="${p.image_url}" alt="${p.name}" loading="lazy" onerror="this.parentElement.innerHTML='🔩'">`
          : '🔩'
        }
      </div>
      <div class="product-body">
        <div class="product-cat">${p.category}</div>
        <div class="product-name">${p.name}</div>
        <p class="product-desc">${p.description || ''}</p>
      </div>
      <div class="product-footer">
        <span class="product-price">${formatPrice(p.price)}</span>
        <span class="product-stock ${p.stock < 5 ? 'low' : ''}">
          ${p.stock > 0 ? (p.stock < 5 ? `Only ${p.stock} left!` : `In Stock`) : 'Out of Stock'}
        </span>
      </div>
    </div>
  `).join('');

  grid.querySelectorAll('.reveal').forEach(el => revealObserver.observe(el));
}

function renderFallbackProducts() {
  const fallback = [
    { id:'1', name: 'Yoshimura R-77 Exhaust', category: 'upgrades', description: 'Full titanium exhaust with carbon fiber end cap.', price: 15999, stock: 5, featured: true, image_url: null },
    { id:'2', name: 'Michelin Pilot Road 5', category: 'parts', description: 'Premium touring tire. 180/55 ZR17.', price: 4500, stock: 20, featured: true, image_url: null },
    { id:'3', name: 'Shoei NXR2 Helmet', category: 'accessories', description: 'Full-face racing helmet with Pinlock visor.', price: 22000, stock: 12, featured: true, image_url: null },
    { id:'4', name: 'Brembo Brake Caliper', category: 'upgrades', description: 'Racing-spec 4-piston radial brake caliper.', price: 18500, stock: 4, featured: true, image_url: null },
    { id:'5', name: 'NGK Iridium Spark Plugs', category: 'parts', description: 'Premium iridium plugs (4pcs).', price: 1200, stock: 50, featured: false, image_url: null },
    { id:'6', name: 'Motul 7100 Engine Oil', category: 'maintenance', description: '4T fully synthetic ester oil. 10W-40.', price: 650, stock: 100, featured: false, image_url: null },
  ];
  state.products = fallback;
  renderProducts(fallback, 'all');
}

document.querySelectorAll('[data-pfilter]').forEach(btn => {
  btn.addEventListener('click', function () {
    document.querySelectorAll('[data-pfilter]').forEach(b => b.classList.remove('active'));
    this.classList.add('active');
    renderProducts(state.products, this.dataset.pfilter);
  });
});

