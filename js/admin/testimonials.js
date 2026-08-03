// ════════════════════════════════════════════════════════
// TESTIMONIALS MANAGEMENT — NOTE: not yet linked in the sidebar nav (see README "Known limitations"). Kept defensive so it never crashes if reached via Archive Inventory restore.
// ════════════════════════════════════════════════════════

async function loadTestimonials() {
  const { data, error } = await window.db.from('testimonials').select('*').eq('archived', false).order('created_at', { ascending: false });
  reportLoadError('Testimonials', error);
  S.testimonials = data || [];
}

// ── TESTIMONIALS ─────────────────────────────────────
function renderTestimonials() {
  // Guarded because the Testimonials management page isn't linked in
  // the sidebar yet (see README) — this is still called by the Archive
  // Inventory restore flow.
  const tbody = document.getElementById('testimonialsBody');
  if (!tbody) return;
  tbody.innerHTML = S.testimonials.length
    ? S.testimonials.map(t => `<tr>
        <td style="font-weight:600">${t.customer_name}</td>
        <td class="text-sm text-muted">${t.motorcycle || '—'}</td>
        <td><span class="star-rating">${'★'.repeat(t.rating || 5)}</span></td>
        <td class="text-sm" style="max-width:280px">${(t.message || '').substring(0,80)}${t.message?.length > 80 ? '…' : ''}</td>
        <td>${t.featured ? '<span class="badge badge-featured">★ Yes</span>' : '<span class="text-muted text-sm">No</span>'}</td>
        <td>
          <div class="action-btns">
            <button class="btn-icon" onclick="openTestimonialModal('${t.id}')">✏️ Edit</button>
            <button class="btn-icon ${t.featured ? 'danger' : 'success'}" onclick="toggleFeatured('${t.id}', ${!t.featured})">${t.featured ? '★ Unfeature' : '☆ Feature'}</button>
            <button class="btn-icon archive" onclick="archiveTestimonial('${t.id}')" title="Archive">📦</button>
          </div>
        </td>
      </tr>`).join('')
    : '<tr><td colspan="6" class="loading-cell">No testimonials found</td></tr>';
}

function openTestimonialModal(id = null) {
  const t = id ? S.testimonials.find(x => x.id === id) : null;
  document.getElementById('modalTitle').textContent = t ? 'Edit Testimonial' : 'Add Testimonial';
  document.getElementById('modalBody').innerHTML = `
    <div class="form-group half-grid">
      <div><label>Customer Name *</label><input id="tName" value="${t?.customer_name || ''}" placeholder="e.g. Juan Dela Cruz" /></div>
      <div><label>Motorcycle</label><input id="tMoto" value="${t?.motorcycle || ''}" placeholder="e.g. Honda CBR600RR" /></div>
    </div>
    <div class="form-group"><label>Rating (1–5)</label>
      <select id="tRating">${[5,4,3,2,1].map(n => `<option value="${n}" ${(t?.rating||5)===n?'selected':''}>${'★'.repeat(n)} (${n})</option>`).join('')}</select>
    </div>
    <div class="form-group"><label>Message *</label><textarea id="tMsg" rows="4" placeholder="Customer review…">${t?.message || ''}</textarea></div>
    <div class="form-group"><label style="display:flex;align-items:center;gap:0.5rem"><input type="checkbox" id="tFeatured" ${t?.featured ? 'checked' : ''} /> Show on website homepage</label></div>`;
  document.getElementById('modalFooter').innerHTML = `
    <button class="modal-btn secondary" onclick="closeModal()">Cancel</button>
    <button class="modal-btn primary" onclick="saveTestimonial('${id || ''}')">💾 Save</button>`;
  openModal();
}

async function saveTestimonial(id) {
  const customer_name = document.getElementById('tName').value.trim();
  const motorcycle = document.getElementById('tMoto').value.trim() || null;
  const rating = parseInt(document.getElementById('tRating').value);
  const message = document.getElementById('tMsg').value.trim();
  const featured = document.getElementById('tFeatured').checked;
  if (!customer_name || !message) { toast('Name and message are required', 'error'); return; }
  const payload = { customer_name, motorcycle, rating, message, featured };
  if (id) {
    const { error } = await window.db.from('testimonials').update(payload).eq('id', id);
    if (error) { toast('Failed to update', 'error'); return; }
    S.testimonials = S.testimonials.map(t => t.id === id ? { ...t, ...payload } : t);
  } else {
    const { data, error } = await window.db.from('testimonials').insert([payload]).select().single();
    if (error) { toast('Failed to add testimonial', 'error'); return; }
    S.testimonials.push(data);
  }
  closeModal(); renderTestimonials(); toast(id ? 'Testimonial updated!' : 'Testimonial added!');
}

async function toggleFeatured(id, featured) {
  const { error } = await window.db.from('testimonials').update({ featured }).eq('id', id);
  if (error) { toast('Failed to update', 'error'); return; }
  S.testimonials = S.testimonials.map(t => t.id === id ? { ...t, featured } : t);
  renderTestimonials(); toast(featured ? 'Now featured on site!' : 'Removed from homepage');
}

async function archiveTestimonial(id) {
  if (!confirm('Archive this testimonial? You can restore it anytime from Archive Inventory.')) return;
  const { error } = await window.db.from('testimonials').update({ archived: true }).eq('id', id);
  if (error) { toast('Failed to archive', 'error'); return; }
  S.testimonials = S.testimonials.filter(t => t.id !== id);
  renderTestimonials();
  refreshArchiveCount();
  toast('Testimonial archived');
}

