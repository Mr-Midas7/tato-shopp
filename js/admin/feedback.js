// ════════════════════════════════════════════════════════
// FEEDBACK MANAGEMENT — NOTE: not yet linked in the sidebar nav (see README "Known limitations"). Kept defensive so it never crashes if reached via Archive Inventory restore.
// ════════════════════════════════════════════════════════

// ══════════════════════════════════════════
// FEEDBACK MANAGEMENT
// ══════════════════════════════════════════

async function loadFeedback() {
  const { data, error } = await window.db.from('testimonials')
    .select('*')
    .eq('archived', false)
    .order('created_at', { ascending: false });
  reportLoadError('Feedback', error);
  S.feedback = data || [];
  S.filteredFeedback = [...S.feedback];

  // Update sidebar badge for pending
  const pending = S.feedback.filter(f => !f.featured).length;
  const badge = document.getElementById('feedbackBadge');
  if (badge) {
    badge.textContent = pending > 0 ? pending : '';
    badge.style.display = pending > 0 ? '' : 'none';
  }
}

function filterFeedback() {
  const q = (document.getElementById('fbSearch')?.value || '').toLowerCase();
  const status = document.getElementById('fbStatusFilter')?.value || '';
  const rating = document.getElementById('fbRatingFilter')?.value || '';
  S.filteredFeedback = S.feedback.filter(f => {
    const matchQ = !q || f.name?.toLowerCase().includes(q) || f.message?.toLowerCase().includes(q);
    const matchStatus = !status
      || (status === 'featured' && f.featured)
      || (status === 'pending' && !f.featured);
    const matchRating = !rating || String(f.rating) === rating;
    return matchQ && matchStatus && matchRating;
  });
  renderFeedbackTable();
}

function renderFeedback() {
  // Stats — guarded because the Feedback page isn't linked in the sidebar
  // yet (see README), so these elements may not exist in the DOM. This
  // function is still called by the Archive Inventory restore flow.
  const total = S.feedback.length;
  const featured = S.feedback.filter(f => f.featured).length;
  const pending = total - featured;
  const avgRating = total ? (S.feedback.reduce((a,f) => a + (f.rating||0), 0) / total).toFixed(1) : '—';
  const setText = (id, val) => { const el = document.getElementById(id); if (el) el.textContent = val; };
  setText('fbStatTotal', total);
  setText('fbStatFeatured', featured);
  setText('fbStatPending', pending);
  setText('fbStatAvg', total ? avgRating + ' ★' : '—');
  renderFeedbackTable();
}

function renderFeedbackTable() {
  const tbody = document.getElementById('feedbackBody');
  if (!tbody) return;
  const list = S.filteredFeedback;
  if (!list.length) {
    tbody.innerHTML = '<tr><td colspan="7" class="loading-cell">No feedback found</td></tr>';
    return;
  }
  tbody.innerHTML = list.map(f => {
    const stars = '★'.repeat(f.rating||0) + '☆'.repeat(5-(f.rating||0));
    const avatarHtml = f.avatar_url
      ? `<img class="fb-avatar" src="${f.avatar_url}" alt="Avatar" />`
      : `<span class="fb-avatar-placeholder">👤</span>`;
    const statusClass = f.featured ? 'featured' : 'pending';
    const statusLabel = f.featured ? 'Featured' : 'Pending';
    const date = f.created_at ? new Date(f.created_at).toLocaleDateString('en-US',{month:'short',day:'numeric',year:'numeric'}) : '—';
    const msg = (f.message||'').length > 80 ? f.message.substring(0,80)+'…' : (f.message||'—');
    return `<tr>
      <td>${avatarHtml}</td>
      <td><strong>${f.name||'—'}</strong></td>
      <td><span class="fb-stars">${'★'.repeat(f.rating||0)}</span><span class="fb-stars-empty">${'☆'.repeat(5-(f.rating||0))}</span></td>
      <td style="max-width:220px;font-size:0.85rem">${msg}</td>
      <td style="white-space:nowrap;font-size:0.82rem;color:var(--text-muted)">${date}</td>
      <td><span class="fb-status-badge ${statusClass}">${statusLabel}</span></td>
      <td>
        ${f.featured
          ? `<button class="btn-icon" onclick="setFeedbackFeatured('${f.id}', false)" title="Unfeature">👁️‍🗨️</button>`
          : `<button class="btn-icon" onclick="setFeedbackFeatured('${f.id}', true)" title="Approve & Feature">✅</button>`
        }
        <button class="btn-icon" onclick="viewFeedbackDetail('${f.id}')" title="View Full">👁️</button>
        <button class="btn-icon archive" onclick="archiveFeedback('${f.id}')" title="Archive">📦</button>
      </td>
    </tr>`;
  }).join('');
}

async function setFeedbackFeatured(id, featured) {
  const { error } = await window.db.from('testimonials').update({ featured }).eq('id', id);
  if (error) { toast('Failed to update', 'error'); return; }
  S.feedback = S.feedback.map(f => f.id === id ? { ...f, featured } : f);
  filterFeedback();
  renderFeedback();
  toast(featured ? '✅ Feedback approved & featured on site!' : 'Removed from featured');
}

async function archiveFeedback(id) {
  if (!confirm('Archive this feedback? You can restore it anytime from Archive Inventory.')) return;
  const { error } = await window.db.from('testimonials').update({ archived: true }).eq('id', id);
  if (error) { toast('Archive failed', 'error'); return; }
  S.feedback = S.feedback.filter(f => f.id !== id);
  filterFeedback();
  renderFeedback();
  refreshArchiveCount();
  toast('Feedback archived');
}

function viewFeedbackDetail(id) {
  const f = S.feedback.find(x => x.id === id);
  if (!f) return;
  const stars = '★'.repeat(f.rating||0) + '☆'.repeat(5-(f.rating||0));
  const avatarHtml = f.avatar_url
    ? `<img src="${f.avatar_url}" style="width:60px;height:60px;border-radius:50%;object-fit:cover;border:2px solid rgba(255,255,255,0.15)" />`
    : `<div style="width:60px;height:60px;border-radius:50%;background:rgba(255,255,255,0.07);display:flex;align-items:center;justify-content:center;font-size:1.8rem">👤</div>`;
  document.getElementById('modalTitle').textContent = 'Feedback Detail';
  document.getElementById('modalBody').innerHTML = `
    <div style="display:flex;gap:1.2rem;align-items:center;margin-bottom:1.2rem">
      ${avatarHtml}
      <div>
        <div style="font-weight:700;font-size:1.05rem">${f.name||'—'}</div>
        <div style="color:#fbbf24;font-size:1.2rem;letter-spacing:-1px">${stars}</div>
        <div style="font-size:0.8rem;color:var(--text-muted)">${f.created_at ? new Date(f.created_at).toLocaleString() : '—'}</div>
      </div>
    </div>
    <div style="background:rgba(255,255,255,0.05);border-radius:10px;padding:1rem;font-size:0.95rem;line-height:1.6;color:var(--text)">
      "${f.message||'No message'}"
    </div>`;
  document.getElementById('modalFooter').innerHTML = f.featured
    ? `<button class="modal-btn" onclick="setFeedbackFeatured('${f.id}',false);closeModal()">Remove from Featured</button>`
    : `<button class="modal-btn primary" onclick="setFeedbackFeatured('${f.id}',true);closeModal()">✅ Approve & Feature</button>`;
  document.getElementById('modalOverlay').classList.add('active');
}
