// ════════════════════════════════════════════════════════
// ARCHIVE INVENTORY — the 📦 panel: restore/permanently-delete archived records
// ════════════════════════════════════════════════════════

// ── ARCHIVE INVENTORY ─────────────────────────────────
// Every table that has an "archive" action in the admin panel.
// `title`/`sub` describe how to render each row in the panel.
const ARCHIVE_TYPES = {
  appointments: {
    label: 'Appointments',
    order: { column: 'created_at', ascending: false },
    title: r => r.customer_name || 'Customer',
    sub: r => [r.service_name, fmt.date(r.appointment_date), r.booking_ref].filter(Boolean).join(' • '),
  },
  services: {
    label: 'Services',
    order: { column: 'name', ascending: true },
    title: r => r.name,
    sub: r => [r.category, r.base_price != null ? fmt.price(r.base_price) : null].filter(Boolean).join(' • '),
  },
  products: {
    label: 'Products',
    order: { column: 'name', ascending: true },
    title: r => r.name,
    sub: r => [r.category, r.price != null ? fmt.price(r.price) : null].filter(Boolean).join(' • '),
  },
  mechanics: {
    label: 'Mechanics',
    order: { column: 'name', ascending: true },
    title: r => r.name,
    sub: r => r.specialty || 'General Mechanic',
  },
  schedule_blocks: {
    label: 'Blocks',
    order: { column: 'block_date', ascending: false },
    title: r => fmt.date(r.block_date),
    sub: r => [r.block_type === 'day' ? 'Full day block' : `Time block ${fmt.time(r.block_time)}`, r.reason].filter(Boolean).join(' • '),
  },
  mechanic_schedules: {
    label: 'Duty',
    order: { column: 'schedule_date', ascending: false },
    title: r => fmt.date(r.schedule_date),
    sub: r => r.mechanics?.name ? `${r.mechanics.name}${r.mechanics.specialty ? ' — ' + r.mechanics.specialty : ''}` : 'Unknown mechanic',
  },
};

let currentArchiveTab = 'appointments';
const archiveDataCache = {};

function toggleArchivePanel(forceState) {
  const panel = document.getElementById('archivePanel');
  const isHidden = panel.classList.contains('hidden');
  const shouldOpen = forceState !== undefined ? forceState : isHidden;
  if (shouldOpen) {
    panel.classList.remove('hidden');
    loadArchiveTab(currentArchiveTab);
  } else {
    panel.classList.add('hidden');
  }
}

document.addEventListener('click', e => {
  const wrap = document.getElementById('archiveWrap');
  if (wrap && !wrap.contains(e.target)) {
    document.getElementById('archivePanel')?.classList.add('hidden');
  }
});

function switchArchiveTab(type) {
  currentArchiveTab = type;
  document.querySelectorAll('.archive-tab').forEach(t => t.classList.toggle('active', t.dataset.atype === type));
  loadArchiveTab(type);
}

async function loadArchiveTab(type) {
  const list = document.getElementById('archiveList');
  list.innerHTML = '<div class="archive-empty"><p>Loading…</p></div>';
  const cfg = ARCHIVE_TYPES[type];
  const selectStr = type === 'mechanic_schedules' ? '*, mechanics(name, specialty)' : '*';
  const { data, error } = await window.db
    .from(type)
    .select(selectStr)
    .eq('archived', true)
    .order(cfg.order.column, { ascending: cfg.order.ascending });

  if (error) {
    list.innerHTML = `<div class="archive-empty"><p>Couldn't load this archive. Make sure the "archived" column has been added (see supabase/archive-migration.sql).</p></div>`;
    return;
  }
  archiveDataCache[type] = data || [];
  renderArchiveList(type);
}

function renderArchiveList(type) {
  const list = document.getElementById('archiveList');
  const data = archiveDataCache[type] || [];
  const cfg = ARCHIVE_TYPES[type];

  if (!data.length) {
    list.innerHTML = `
      <div class="archive-empty">
        <svg xmlns="http://www.w3.org/2000/svg" width="32" height="32" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round" style="opacity:0.3"><rect x="2" y="3" width="20" height="5" rx="1"/><path d="M4 8v11a1 1 0 0 0 1 1h14a1 1 0 0 0 1-1V8"/><path d="M10 12h4"/></svg>
        <p>No archived ${cfg.label.toLowerCase()}</p>
      </div>`;
    return;
  }

  list.innerHTML = data.map(r => `
    <div class="archive-item">
      <div class="archive-item-body">
        <div class="archive-item-title">${cfg.title(r)}</div>
        <div class="archive-item-sub">${cfg.sub(r) || '—'}</div>
      </div>
      <div class="archive-item-actions">
        <button class="archive-restore-btn" onclick="restoreArchivedItem('${type}','${r.id}')" title="Restore">♻️ Restore</button>
        <button class="archive-delete-btn" onclick="permanentlyDeleteArchived('${type}','${r.id}')" title="Delete permanently">🗑</button>
      </div>
    </div>`).join('');
}

async function restoreArchivedItem(type, id) {
  const { error } = await window.db.from(type).update({ archived: false }).eq('id', id);
  if (error) { toast('Failed to restore', 'error'); return; }
  archiveDataCache[type] = (archiveDataCache[type] || []).filter(r => r.id !== id);
  renderArchiveList(type);
  refreshArchiveCount();
  await refreshEntityData(type);
  toast('Restored successfully');
}

async function permanentlyDeleteArchived(type, id) {
  if (!confirm('Permanently delete this item? This cannot be undone.')) return;
  const { error } = await window.db.from(type).delete().eq('id', id);
  if (error) { toast('Failed to delete', 'error'); return; }
  archiveDataCache[type] = (archiveDataCache[type] || []).filter(r => r.id !== id);
  renderArchiveList(type);
  refreshArchiveCount();
  toast('Permanently deleted');
}

// Refreshes whichever on-screen list corresponds to a restored record
async function refreshEntityData(type) {
  switch (type) {
    case 'appointments':
      await loadAppointments(); renderAppointments(); buildDashboard();
      break;
    case 'services':
      await loadServices(); renderServices();
      break;
    case 'products':
      await loadProducts(); renderProducts();
      break;
    case 'mechanics':
      await loadMechanics(); renderMechanics();
      break;
    case 'schedule_blocks':
      await loadBlocks();
      break;
    case 'mechanic_schedules':
      await loadDutySchedules(); renderDutySchedule();
      break;
  }
}

async function refreshArchiveCount() {
  const types = Object.keys(ARCHIVE_TYPES);
  try {
    const results = await Promise.all(
      types.map(t => window.db.from(t).select('*', { count: 'exact', head: true }).eq('archived', true))
    );
    const total = results.reduce((sum, r) => sum + (r.count || 0), 0);
    const countEl = document.getElementById('archiveCount');
    if (!countEl) return;
    if (total > 0) {
      countEl.textContent = total > 99 ? '99+' : total;
      countEl.classList.remove('hidden');
    } else {
      countEl.classList.add('hidden');
    }
  } catch (e) {
    console.warn('Could not refresh archive count:', e);
  }
}

