// ════════════════════════════════════════════════════════
// PRICE MANAGEMENT — the only place price changes happen.
// Shop Management's Add/Edit modal only sets the *starting*
// price when a service or product is first created (see
// js/admin/shop.js — the price field there is disabled once
// an item already exists). Every change made here writes a
// row to price_history alongside the update, so there's a
// full audit trail of who changed what, from what, to what.
// ════════════════════════════════════════════════════════

let priceHistory = [];
let filteredPricing = [];

// Build one flat list combining services + products so they
// can be searched/filtered/sorted together.
function getPricingRows() {
  const services = S.services.map(s => ({
    type: 'service', id: s.id, name: s.name, category: s.category, price: s.base_price,
  }));
  const products = S.products.map(p => ({
    type: 'product', id: p.id, name: p.name, category: p.category, price: p.price,
  }));
  return [...services, ...products].sort((a, b) => a.name.localeCompare(b.name));
}

function renderPricingTable() {
  filteredPricing = getPricingRows();
  filterPricing();
}

function filterPricing() {
  const type = document.getElementById('pricingTypeFilter').value;
  const q = document.getElementById('pricingSearch').value.trim().toLowerCase();
  let rows = getPricingRows();
  if (type !== 'all') rows = rows.filter(r => r.type === type);
  if (q) rows = rows.filter(r => r.name.toLowerCase().includes(q) || r.category.toLowerCase().includes(q));

  const tbody = document.getElementById('pricingBody');
  tbody.innerHTML = rows.length ? rows.map(r => `
    <tr>
      <td style="font-weight:600">${r.name}</td>
      <td><span class="badge ${r.type === 'service' ? 'badge-confirmed' : 'badge-pending'}">${r.type === 'service' ? '🔧 Service' : '🛒 Product'}</span></td>
      <td><span class="badge badge-in_progress">${r.category}</span></td>
      <td style="color:var(--yellow);font-weight:700;font-size:1rem">${fmt.price(r.price)}</td>
      <td><button class="btn-icon" onclick="openPriceEditModal('${r.type}','${r.id}')">✏️ Edit Price</button></td>
    </tr>`).join('')
    : '<tr><td colspan="5" class="loading-cell">No items found</td></tr>';
}

function openPriceEditModal(type, id) {
  const item = type === 'service' ? S.services.find(x => x.id === id) : S.products.find(x => x.id === id);
  if (!item) { toast('Item not found', 'error'); return; }
  const currentPrice = type === 'service' ? item.base_price : item.price;

  document.getElementById('modalTitle').textContent = `Edit Price — ${item.name}`;
  document.getElementById('modalBody').innerHTML = `
    <div class="price-edit-current">
      <span class="price-edit-current-label">Current Price</span>
      <span class="price-edit-current-value">${fmt.price(currentPrice)}</span>
    </div>
    <div class="form-group">
      <label>New Price (₱) *</label>
      <input type="number" id="pmNewPrice" value="${currentPrice}" step="0.01" min="0" />
    </div>
    <div class="form-group">
      <label>Reason for change (optional)</label>
      <input type="text" id="pmNote" placeholder="e.g. Supplier cost increase, promo pricing…" />
    </div>`;
  document.getElementById('modalFooter').innerHTML = `
    <button class="modal-btn secondary" onclick="closeModal()">Cancel</button>
    <button class="modal-btn primary" onclick="savePriceChange('${type}','${id}')">💾 Update Price</button>`;
  openModal();
}

async function savePriceChange(type, id) {
  const newPrice = parseFloat(document.getElementById('pmNewPrice').value);
  const note = document.getElementById('pmNote').value.trim() || null;

  if (isNaN(newPrice) || newPrice < 0) { toast('Enter a valid price', 'error'); return; }

  const table = type === 'service' ? 'services' : 'products';
  const priceField = type === 'service' ? 'base_price' : 'price';
  const item = type === 'service' ? S.services.find(x => x.id === id) : S.products.find(x => x.id === id);
  if (!item) { toast('Item not found', 'error'); return; }

  const oldPrice = type === 'service' ? item.base_price : item.price;

  if (newPrice === oldPrice) { toast('That\'s already the current price'); closeModal(); return; }

  const { error: updateError } = await window.db.from(table).update({ [priceField]: newPrice }).eq('id', id);
  if (updateError) { toast('Failed to update price', 'error'); return; }

  // Log it — this table only ever gets written to from here
  const { error: historyError } = await window.db.from('price_history').insert([{
    item_type: type, item_id: id, item_name: item.name,
    old_price: oldPrice, new_price: newPrice, note,
  }]);
  if (historyError) console.warn('Price updated, but failed to log history:', historyError);

  // Reflect locally
  if (type === 'service') item.base_price = newPrice; else item.price = newPrice;

  closeModal();
  renderPricingTable();
  loadPriceHistory();
  toast('Price updated!');
}

async function loadPriceHistory() {
  const { data, error } = await window.db
    .from('price_history')
    .select('*')
    .order('changed_at', { ascending: false })
    .limit(25);
  if (error) { console.warn('Could not load price history:', error); priceHistory = []; }
  else priceHistory = data || [];
  renderPriceHistory();
}

function renderPriceHistory() {
  const tbody = document.getElementById('priceHistoryBody');
  if (!tbody) return;
  tbody.innerHTML = priceHistory.length ? priceHistory.map(h => `
    <tr>
      <td style="font-weight:600">${h.item_name}</td>
      <td><span class="badge ${h.item_type === 'service' ? 'badge-confirmed' : 'badge-pending'}">${h.item_type === 'service' ? '🔧 Service' : '🛒 Product'}</span></td>
      <td class="price-change-cell">
        <span class="price-change-old">${fmt.price(h.old_price)}</span>
        <span class="price-change-arrow">→</span>
        <span class="price-change-new">${fmt.price(h.new_price)}</span>
      </td>
      <td class="text-sm text-muted">${h.note || '—'}</td>
      <td class="text-sm text-muted">${fmt.dt(h.changed_at)}</td>
    </tr>`).join('')
    : '<tr><td colspan="5" class="loading-cell">No price changes yet</td></tr>';
}
