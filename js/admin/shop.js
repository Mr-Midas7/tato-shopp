// ════════════════════════════════════════════════════════
// SHOP MANAGEMENT — services & products: render, add/edit modals, image picker (URL/upload), archive
// ════════════════════════════════════════════════════════

async function loadServices() {
  const { data, error } = await window.db.from('services').select('*').eq('archived', false).order('category');
  reportLoadError('Services', error);
  S.services = data || [];
}

async function loadProducts() {
  const { data, error } = await window.db.from('products').select('*').eq('archived', false).order('featured', { ascending: false });
  reportLoadError('Products', error);
  S.products = data || [];
}

// ── SERVICES ─────────────────────────────────────────
function renderServices() {
  document.getElementById('servicesBody').innerHTML = S.services.length
    ? S.services.map(s => `<tr>
        <td style="font-size:1.5rem">${s.icon || '🔧'}</td>
        <td style="font-weight:600">${s.name}</td>
        <td><span class="badge badge-${s.category === 'repair' ? 'in_progress' : s.category === 'upgrade' ? 'confirmed' : s.category === 'maintenance' ? 'completed' : 'pending'}">${s.category}</span></td>
        <td><span class="badge ${s.active ? 'badge-active' : 'badge-inactive'}">${s.active ? 'Active' : 'Inactive'}</span></td>
        <td>
          <div class="action-btns">
            <button class="btn-icon" onclick="openServiceModal('${s.id}')">✏️ Edit</button>
            <button class="btn-icon archive" onclick="archiveService('${s.id}')" title="Archive">📦</button>
          </div>
        </td>
      </tr>`).join('')
    : '<tr><td colspan="5" class="loading-cell">No services found</td></tr>';
}

// ── IMAGE PICKER (URL or Storage upload) ──────────────
// Reused by both the Service and Product modals. `prefix` scopes
// all element IDs (e.g. 'sImg' for services, 'pImg' for products)
// so the two can appear in different modals without colliding.
function imagePickerHTML(prefix, currentUrl) {
  const hasUrl = !!currentUrl;
  return `
    <div class="form-group">
      <label>Picture</label>
      <div class="img-tabs">
        <button type="button" class="img-tab active" data-tab="url" onclick="switchImgTab('${prefix}','url')">🔗 URL</button>
        <button type="button" class="img-tab" data-tab="upload" onclick="switchImgTab('${prefix}','upload')">📁 Upload</button>
      </div>
      <div class="img-tab-panel" id="${prefix}PanelUrl">
        <input id="${prefix}Url" value="${currentUrl || ''}" placeholder="https://images.example.com/photo.jpg" oninput="updateImgPreview('${prefix}')" />
      </div>
      <div class="img-tab-panel hidden" id="${prefix}PanelUpload">
        <input type="file" id="${prefix}File" accept="image/*" onchange="handleImgFileUpload(event,'${prefix}')" />
        <div class="img-upload-status" id="${prefix}UploadStatus"></div>
      </div>
      <div class="img-preview-wrap ${hasUrl ? '' : 'hidden'}" id="${prefix}PreviewWrap">
        <img id="${prefix}Preview" class="img-preview" src="${currentUrl || ''}" onerror="this.closest('.img-preview-wrap').classList.add('hidden')" onload="this.closest('.img-preview-wrap').classList.remove('hidden')" />
      </div>
    </div>`;
}

function switchImgTab(prefix, tab) {
  const wrap = document.getElementById(`${prefix}PanelUrl`).closest('.form-group');
  wrap.querySelectorAll('.img-tab').forEach(b => b.classList.toggle('active', b.dataset.tab === tab));
  document.getElementById(`${prefix}PanelUrl`).classList.toggle('hidden', tab !== 'url');
  document.getElementById(`${prefix}PanelUpload`).classList.toggle('hidden', tab !== 'upload');
}

function updateImgPreview(prefix) {
  const url = document.getElementById(`${prefix}Url`).value.trim();
  const wrap = document.getElementById(`${prefix}PreviewWrap`);
  const img = document.getElementById(`${prefix}Preview`);
  if (url) { img.src = url; } else { wrap.classList.add('hidden'); }
}

async function handleImgFileUpload(event, prefix) {
  const file = event.target.files[0];
  if (!file) return;
  const statusEl = document.getElementById(`${prefix}UploadStatus`);
  statusEl.textContent = '⏳ Uploading…';
  statusEl.className = 'img-upload-status uploading';

  try {
    if (!file.type.startsWith('image/')) throw new Error('Please choose an image file.');
    if (file.size > 5 * 1024 * 1024) throw new Error('Image must be under 5MB.');

    const ext = (file.name.split('.').pop() || 'jpg').toLowerCase();
    const path = `${prefix}-${Date.now()}-${Math.random().toString(36).slice(2, 8)}.${ext}`;

    const { error: upErr } = await window.db.storage.from('shop-images').upload(path, file, { upsert: false });
    if (upErr) throw upErr;

    const { data: pub } = window.db.storage.from('shop-images').getPublicUrl(path);
    document.getElementById(`${prefix}Url`).value = pub.publicUrl;
    updateImgPreview(prefix);

    statusEl.textContent = '✓ Uploaded';
    statusEl.className = 'img-upload-status success';
  } catch (err) {
    console.error('Image upload failed:', err);
    statusEl.textContent = '✗ ' + (err.message || 'Upload failed. Make sure the "shop-images" storage bucket exists (see supabase/migration.sql).');
    statusEl.className = 'img-upload-status error';
  }
}

function openServiceModal(id = null) {
  const s = id ? S.services.find(x => x.id === id) : null;
  document.getElementById('modalTitle').textContent = s ? 'Edit Service' : 'Add New Service';
  document.getElementById('modalBody').innerHTML = `
    <div class="form-group"><label>Service Name *</label><input id="sName" value="${s?.name || ''}" placeholder="e.g. Full Engine Tune-Up" /></div>
    <div class="form-group half-grid">
      <div><label>Category *</label>
        <select id="sCat">
          ${['repair','upgrade','accessories','maintenance'].map(c => `<option value="${c}" ${s?.category===c?'selected':''}>${c}</option>`).join('')}
        </select></div>
      <div><label>Icon (emoji)</label><input id="sIcon" value="${s?.icon || '🔧'}" placeholder="🔧" /></div>
    </div>
    <div class="form-group half-grid">
      ${s
        ? `<div><label>Base Price (₱)</label>
             <div class="price-locked">
               <span class="price-locked-value">${fmt.price(s.base_price)}</span>
               <button type="button" class="price-locked-link" onclick="closeModal();switchPage('pricing')">💲 Change in Price Management</button>
             </div></div>`
        : `<div><label>Starting Price (₱) *</label><input type="number" id="sPrice" value="" placeholder="500" /></div>`}
      <div><label>Duration (minutes)</label><input type="number" id="sDuration" value="${s?.duration_minutes || 60}" /></div>
    </div>
    <div class="form-group"><label>Description</label><textarea id="sDesc" rows="3" placeholder="Describe what this service includes…">${s?.description || ''}</textarea></div>
    ${imagePickerHTML('sImg', s?.image_url)}
    <div class="form-group"><label style="display:flex;align-items:center;gap:0.5rem"><input type="checkbox" id="sActive" ${s?.active !== false ? 'checked' : ''} /> Active (visible to customers)</label></div>`;
  document.getElementById('modalFooter').innerHTML = `
    <button class="modal-btn secondary" onclick="closeModal()">Cancel</button>
    <button class="modal-btn primary" onclick="saveService('${id || ''}')">💾 Save Service</button>`;
  openModal();
}

async function saveService(id) {
  const name = document.getElementById('sName').value.trim();
  const category = document.getElementById('sCat').value;
  const duration_minutes = parseInt(document.getElementById('sDuration').value) || 60;
  const description = document.getElementById('sDesc').value.trim();
  const icon = document.getElementById('sIcon').value.trim() || '🔧';
  const image_url = document.getElementById('sImgUrl').value.trim() || null;
  const active = document.getElementById('sActive').checked;

  if (!name || !category) { toast('Please fill all required fields', 'error'); return; }

  const payload = { name, category, duration_minutes, description, icon, image_url, active };

  if (id) {
    // Editing an existing service — price is intentionally excluded here.
    // It can only be changed from the Price Management page.
    const { error } = await window.db.from('services').update(payload).eq('id', id);
    if (error) { toast('Failed to update service', 'error'); return; }
    S.services = S.services.map(s => s.id === id ? { ...s, ...payload } : s);
  } else {
    // New service — needs a starting price, which isn't a "price change" yet.
    const base_price = parseFloat(document.getElementById('sPrice').value);
    if (isNaN(base_price) || base_price < 0) { toast('Enter a valid starting price', 'error'); return; }
    const { data, error } = await window.db.from('services').insert([{ ...payload, base_price }]).select().single();
    if (error) { toast('Failed to add service', 'error'); return; }
    S.services.push(data);
  }
  closeModal(); renderServices(); toast(id ? 'Service updated!' : 'Service added!');
}

async function archiveService(id) {
  if (!confirm('Archive this service? You can restore it anytime from Archive Inventory.')) return;
  const { error } = await window.db.from('services').update({ archived: true }).eq('id', id);
  if (error) { toast('Failed to archive', 'error'); return; }
  S.services = S.services.filter(s => s.id !== id);
  renderServices();
  refreshArchiveCount();
  toast('Service archived');
}

// ── PRODUCTS ─────────────────────────────────────────
function renderProducts() {
  document.getElementById('productsBody').innerHTML = S.products.length
    ? S.products.map(p => `<tr>
        <td>
          <div style="font-weight:600">${p.name}</div>
          <div class="text-sm text-muted">${(p.description || '').substring(0,50)}${p.description?.length > 50 ? '…' : ''}</div>
        </td>
        <td><span class="badge badge-pending">${p.category}</span></td>
        <td style="color:var(--yellow);font-weight:700">${fmt.price(p.price)}</td>
        <td><span style="color:${p.stock < 5 ? 'var(--error)' : 'var(--success)'}">${p.stock}</span></td>
        <td>${p.featured ? '<span class="badge badge-featured">★ Featured</span>' : '<span class="text-muted text-sm">—</span>'}</td>
        <td>
          <div class="action-btns">
            <button class="btn-icon" onclick="openProductModal('${p.id}')">✏️ Edit</button>
            <button class="btn-icon archive" onclick="archiveProduct('${p.id}')" title="Archive">📦</button>
          </div>
        </td>
      </tr>`).join('')
    : '<tr><td colspan="6" class="loading-cell">No products found</td></tr>';
}

function openProductModal(id = null) {
  const p = id ? S.products.find(x => x.id === id) : null;
  document.getElementById('modalTitle').textContent = p ? 'Edit Product' : 'Add New Product';
  document.getElementById('modalBody').innerHTML = `
    <div class="form-group"><label>Product Name *</label><input id="pName" value="${p?.name || ''}" placeholder="e.g. Yoshimura R-77 Exhaust" /></div>
    <div class="form-group half-grid">
      <div><label>Category *</label>
        <select id="pCat">${['parts','accessories','upgrades','maintenance'].map(c => `<option value="${c}" ${p?.category===c?'selected':''}>${c}</option>`).join('')}</select></div>
      ${p
        ? `<div><label>Price (₱)</label>
             <div class="price-locked">
               <span class="price-locked-value">${fmt.price(p.price)}</span>
               <button type="button" class="price-locked-link" onclick="closeModal();switchPage('pricing')">💲 Change in Price Management</button>
             </div></div>`
        : `<div><label>Starting Price (₱) *</label><input type="number" id="pPrice" value="" placeholder="1500" /></div>`}
    </div>
    <div class="form-group"><label>Stock Quantity</label><input type="number" id="pStock" value="${p?.stock ?? 0}" /></div>
    <div class="form-group"><label>Description</label><textarea id="pDesc" rows="3" placeholder="Describe this product…">${p?.description || ''}</textarea></div>
    ${imagePickerHTML('pImg', p?.image_url)}
    <div class="form-group"><label style="display:flex;align-items:center;gap:0.5rem"><input type="checkbox" id="pFeatured" ${p?.featured ? 'checked' : ''} /> Feature this product on homepage</label></div>`;
  document.getElementById('modalFooter').innerHTML = `
    <button class="modal-btn secondary" onclick="closeModal()">Cancel</button>
    <button class="modal-btn primary" onclick="saveProduct('${id || ''}')">💾 Save Product</button>`;
  openModal();
}

async function saveProduct(id) {
  const name = document.getElementById('pName').value.trim();
  const category = document.getElementById('pCat').value;
  const stock = parseInt(document.getElementById('pStock').value) || 0;
  const image_url = document.getElementById('pImgUrl').value.trim() || null;
  const description = document.getElementById('pDesc').value.trim();
  const featured = document.getElementById('pFeatured').checked;

  if (!name || !category) { toast('Please fill all required fields', 'error'); return; }

  const payload = { name, category, stock, image_url, description, featured };

  if (id) {
    // Editing an existing product — price is intentionally excluded here.
    // It can only be changed from the Price Management page.
    const { error } = await window.db.from('products').update(payload).eq('id', id);
    if (error) { toast('Failed to update product', 'error'); return; }
    S.products = S.products.map(p => p.id === id ? { ...p, ...payload } : p);
  } else {
    // New product — needs a starting price, which isn't a "price change" yet.
    const price = parseFloat(document.getElementById('pPrice').value);
    if (isNaN(price) || price < 0) { toast('Enter a valid starting price', 'error'); return; }
    const { data, error } = await window.db.from('products').insert([{ ...payload, price }]).select().single();
    if (error) { toast('Failed to add product', 'error'); return; }
    S.products.push(data);
  }
  closeModal(); renderProducts(); toast(id ? 'Product updated!' : 'Product added!');
}

async function archiveProduct(id) {
  if (!confirm('Archive this product? You can restore it anytime from Archive Inventory.')) return;
  const { error } = await window.db.from('products').update({ archived: true }).eq('id', id);
  if (error) { toast('Failed to archive', 'error'); return; }
  S.products = S.products.filter(p => p.id !== id);
  renderProducts();
  refreshArchiveCount();
  toast('Product archived');
}

