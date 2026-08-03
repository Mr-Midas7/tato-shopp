// ════════════════════════════════════════════════════════
// REPORTS & ANALYTICS — period filters, KPIs, charts, CSV/PDF export
// ════════════════════════════════════════════════════════

// ═══════════════════════════════════════════════════
// REPORTS & ANALYTICS
// ═══════════════════════════════════════════════════

const reportsState = { period: 30, completedPage: 0, completedPageSize: 10, customFrom: null, customTo: null };

// ── Period filter buttons ─────────────────────────
document.addEventListener('DOMContentLoaded', () => {
  // Set default date inputs to sensible range
  const today = new Date().toISOString().slice(0, 10);
  const thirtyAgo = new Date(); thirtyAgo.setDate(thirtyAgo.getDate() - 30);
  const fromDefault = thirtyAgo.toISOString().slice(0, 10);
  const fromEl = document.getElementById('reportDateFrom');
  const toEl = document.getElementById('reportDateTo');
  if (fromEl) { fromEl.value = fromDefault; fromEl.max = today; }
  if (toEl) { toEl.value = today; toEl.max = today; }

  document.querySelectorAll('.period-btn').forEach(btn => {
    btn.addEventListener('click', () => {
      document.querySelectorAll('.period-btn').forEach(b => b.classList.remove('active'));
      btn.classList.add('active');
      const period = btn.dataset.period;
      const customRange = document.getElementById('customDateRange');
      if (period === 'custom') {
        customRange.classList.add('open');
        applyCustomRange();
      } else {
        customRange.classList.remove('open');
        reportsState.period = parseInt(period);
        reportsState.customFrom = null;
        reportsState.customTo = null;
        reportsState.completedPage = 0;
        renderReports(reportsState.period);
      }
    });
  });
});

function applyCustomRange() {
  const from = document.getElementById('reportDateFrom').value;
  const to = document.getElementById('reportDateTo').value;
  if (!from || !to) return;
  if (from > to) {
    document.getElementById('customRangeResult').textContent = '⚠️ From date must be before To date';
    document.getElementById('customRangeResult').style.color = 'var(--error)';
    return;
  }
  reportsState.customFrom = from;
  reportsState.customTo = to;
  reportsState.period = 'custom';
  reportsState.completedPage = 0;
  const days = Math.round((new Date(to) - new Date(from)) / 86400000) + 1;
  const resultEl = document.getElementById('customRangeResult');
  resultEl.textContent = `${days} day${days !== 1 ? 's' : ''} selected`;
  resultEl.style.color = 'var(--success)';
  renderReports('custom');
}

function getFilteredAppts(days) {
  if (days === 'custom') {
    const from = reportsState.customFrom;
    const to = reportsState.customTo;
    if (!from || !to) return S.appointments;
    return S.appointments.filter(a => {
      const d = (a.appointment_date || a.created_at.slice(0, 10));
      return d >= from && d <= to;
    });
  }
  if (days === 0) return S.appointments;
  const cutoff = new Date();
  cutoff.setDate(cutoff.getDate() - days);
  return S.appointments.filter(a => new Date(a.created_at) >= cutoff);
}

function renderReports(days) {
  const appts = getFilteredAppts(days);
  const prevAppts = days === 0 ? [] : getPrevPeriodAppts(days);
  renderReportsKPIs(appts, prevAppts, days);
  renderAppointmentsTimeline(appts, days);
  renderDayOfWeekChart(appts);
  renderTimeHeatmap(appts);
  renderCategoryChart(appts);
  renderCompletedJobs(appts);
  renderTopServices(appts);
  renderProductsTable();
  renderProductsCategoryChart();
  renderNewProducts();
  renderStockChart();
}

function getPrevPeriodAppts(days) {
  const now = new Date();
  const end = new Date(); end.setDate(now.getDate() - days);
  const start = new Date(); start.setDate(now.getDate() - days * 2);
  return S.appointments.filter(a => {
    const d = new Date(a.created_at);
    return d >= start && d < end;
  });
}

// ── KPIs ─────────────────────────────────────────
function renderReportsKPIs(appts, prev, days) {
  const completed = appts.filter(a => a.status === 'completed').length;
  const cancelled = appts.filter(a => a.status === 'cancelled').length;
  const customers = new Set(appts.map(a => a.customer_phone)).size;
  const rate = appts.length ? ((completed / appts.length) * 100).toFixed(1) : '0.0';

  const prevCompleted = prev.filter(a => a.status === 'completed').length;
  const prevCustomers = new Set(prev.map(a => a.customer_phone)).size;

  function delta(curr, old) {
    if (!old) return '';
    const diff = curr - old;
    const pct = ((diff / old) * 100).toFixed(0);
    const arrow = diff >= 0 ? '▲' : '▼';
    const cls = diff >= 0 ? 'delta-up' : 'delta-down';
    return `<span class="${cls}">${arrow} ${Math.abs(pct)}% vs prev period</span>`;
  }

  const periodLabel = days === 0 ? 'All time' : `Last ${days} days`;

  document.getElementById('rKpiTotal').textContent = appts.length;
  document.getElementById('rKpiTotalSub').innerHTML = `${periodLabel} ${delta(appts.length, prev.length)}`;
  document.getElementById('rKpiCompleted').textContent = completed;
  document.getElementById('rKpiCompletedSub').innerHTML = delta(completed, prevCompleted);
  document.getElementById('rKpiCustomers').textContent = customers;
  document.getElementById('rKpiCustomersSub').innerHTML = delta(customers, prevCustomers);
  document.getElementById('rKpiProducts').textContent = S.products.length;
  document.getElementById('rKpiProductsSub').innerHTML = `${S.products.filter(p => p.featured).length} featured`;
  document.getElementById('rKpiRate').textContent = rate + '%';
  document.getElementById('rKpiRateSub').innerHTML = `${completed} of ${appts.length} jobs`;
  document.getElementById('rKpiCancelled').textContent = cancelled;
  document.getElementById('rKpiCancelledSub').innerHTML = appts.length ? `${((cancelled/appts.length)*100).toFixed(1)}% cancellation rate` : '';
}

// ── Appointments over time (bar timeline) ────────
function renderAppointmentsTimeline(appts, days) {
  const el = document.getElementById('reportsTimeline');
  const label = document.getElementById('apptTimelineLabel');
  if (!appts.length) { el.innerHTML = '<p class="no-data">No appointments in this period</p>'; return; }

  const buckets = {};
  const now = new Date();

  if (days <= 30 || days === 0) {
    // Daily buckets
    appts.forEach(a => {
      const key = a.appointment_date ? a.appointment_date.slice(0, 10) : a.created_at.slice(0, 10);
      buckets[key] = (buckets[key] || 0) + 1;
    });
    if (label) label.textContent = 'Daily';
  } else {
    // Weekly buckets
    appts.forEach(a => {
      const d = new Date(a.appointment_date || a.created_at);
      const weekStart = new Date(d); weekStart.setDate(d.getDate() - d.getDay());
      const key = weekStart.toISOString().slice(0, 10);
      buckets[key] = (buckets[key] || 0) + 1;
    });
    if (label) label.textContent = 'Weekly';
  }

  const sorted = Object.entries(buckets).sort((a, b) => a[0].localeCompare(b[0]));
  const max = Math.max(...sorted.map(([, v]) => v), 1);

  el.innerHTML = `<div class="timeline-bars">
    ${sorted.map(([date, count]) => {
      const h = Math.max(8, Math.round((count / max) * 100));
      const d = new Date(date + 'T00:00:00');
      const shortDate = d.toLocaleDateString('en-PH', { month: 'short', day: 'numeric' });
      return `<div class="tl-bar-wrap">
        <div class="tl-bar-val">${count}</div>
        <div class="tl-bar" style="height:${h}%" title="${shortDate}: ${count} appointment${count>1?'s':''}"></div>
        <div class="tl-bar-label">${shortDate}</div>
      </div>`;
    }).join('')}
  </div>`;
}

// ── Day of Week chart ────────────────────────────
function renderDayOfWeekChart(appts) {
  const el = document.getElementById('reportsDOW');
  const days = ['Sun','Mon','Tue','Wed','Thu','Fri','Sat'];
  const counts = [0,0,0,0,0,0,0];
  appts.forEach(a => {
    if (a.appointment_date) {
      const d = new Date(a.appointment_date + 'T00:00:00');
      counts[d.getDay()]++;
    }
  });
  const max = Math.max(...counts, 1);
  const colors = ['#4488FF','#FFD000','#00C97A','#FF9800','#9C5CF5','#FF4545','#00C9D1'];

  el.innerHTML = `<div class="dow-chart">
    ${days.map((day, i) => {
      const pct = ((counts[i] / max) * 100).toFixed(1);
      const isBusiest = counts[i] === max && max > 0;
      return `<div class="dow-row${isBusiest ? ' busiest' : ''}">
        <div class="dow-label">${day}${isBusiest ? ' 🔥' : ''}</div>
        <div class="dow-bar-track">
          <div class="dow-bar-fill" style="width:${pct}%;background:${colors[i]}">
            <span class="dow-bar-val">${counts[i]}</span>
          </div>
        </div>
      </div>`;
    }).join('')}
  </div>`;
}

// ── Time Heatmap ─────────────────────────────────
function renderTimeHeatmap(appts) {
  const el = document.getElementById('reportsTimeHeat');
  const slots = [
    { val:'08:00', label:'8:00 AM' }, { val:'09:00', label:'9:00 AM' },
    { val:'10:00', label:'10:00 AM' }, { val:'11:00', label:'11:00 AM' },
    { val:'13:00', label:'1:00 PM' }, { val:'14:00', label:'2:00 PM' },
    { val:'15:00', label:'3:00 PM' }, { val:'16:00', label:'4:00 PM' },
  ];
  const counts = {};
  slots.forEach(s => counts[s.val] = 0);
  appts.forEach(a => {
    if (a.appointment_time) {
      const key = a.appointment_time.slice(0, 5);
      if (counts[key] !== undefined) counts[key]++;
    }
  });
  const max = Math.max(...Object.values(counts), 1);

  el.innerHTML = `<div class="time-heat-grid">
    ${slots.map(s => {
      const c = counts[s.val];
      const intensity = c / max;
      const alpha = (0.1 + intensity * 0.9).toFixed(2);
      const isBusiest = c === max && max > 0;
      return `<div class="heat-cell" style="background:rgba(255,208,0,${alpha})" title="${s.label}: ${c} appointments">
        <div class="heat-label">${s.label}</div>
        <div class="heat-val">${c}${isBusiest ? ' 🔥' : ''}</div>
      </div>`;
    }).join('')}
  </div>`;
}

// ── Category chart ───────────────────────────────
function renderCategoryChart(appts) {
  const el = document.getElementById('reportsCatChart');
  const cats = { repair:'🔧 Repair', upgrade:'⚡ Upgrade', accessories:'🛒 Accessories', maintenance:'🛢️ Maintenance' };
  const colors = { repair:'#FF9800', upgrade:'#4488FF', accessories:'#00C97A', maintenance:'#FFD000' };
  const counts = { repair:0, upgrade:0, accessories:0, maintenance:0 };
  appts.forEach(a => { if (counts[a.service_category] !== undefined) counts[a.service_category]++; });
  const max = Math.max(...Object.values(counts), 1);
  const total = Object.values(counts).reduce((s, v) => s + v, 0) || 1;

  el.innerHTML = `<div class="cat-chart">
    ${Object.entries(cats).map(([key, label]) => {
      const c = counts[key];
      const pct = ((c / total) * 100).toFixed(1);
      return `<div class="cat-row">
        <div class="cat-label">${label}</div>
        <div class="cat-bar-track">
          <div class="cat-bar-fill" style="width:${((c/max)*100).toFixed(1)}%;background:${colors[key]}"></div>
        </div>
        <div class="cat-stat">${c} <span class="text-muted">(${pct}%)</span></div>
      </div>`;
    }).join('')}
  </div>`;
}

// ── Completed Jobs table ─────────────────────────
function renderCompletedJobs(appts) {
  const jobs = appts.filter(a => a.status === 'completed').sort((a, b) =>
    new Date(b.appointment_date) - new Date(a.appointment_date));

  const page = reportsState.completedPage;
  const size = reportsState.completedPageSize;
  const total = jobs.length;
  const slice = jobs.slice(page * size, (page + 1) * size);

  document.getElementById('completedJobsCount').textContent = `${total} completed job${total !== 1 ? 's' : ''}`;
  document.getElementById('completedJobsBody').innerHTML = slice.length
    ? slice.map(a => `<tr>
        <td><span class="ref-code">${a.booking_ref || '—'}</span></td>
        <td>${a.customer_name}</td>
        <td class="text-sm text-muted">${a.motorcycle_brand} ${a.motorcycle_model}${a.motorcycle_year ? ' ' + a.motorcycle_year : ''}</td>
        <td class="text-sm">${a.service_name}</td>
        <td class="text-sm">${fmt.date(a.appointment_date)}</td>
        <td><span class="cat-badge cat-${a.service_category}">${a.service_category}</span></td>
      </tr>`).join('')
    : '<tr><td colspan="6" class="loading-cell">No completed jobs in this period</td></tr>';

  const totalPages = Math.ceil(total / size);
  document.getElementById('completedJobsFooter').innerHTML = totalPages > 1
    ? `<div class="pagination">
        <button class="btn-sm" onclick="changeCompletedPage(-1)" ${page === 0 ? 'disabled' : ''}>‹ Prev</button>
        <span class="page-info">Page ${page + 1} of ${totalPages}</span>
        <button class="btn-sm" onclick="changeCompletedPage(1)" ${page >= totalPages - 1 ? 'disabled' : ''}>Next ›</button>
      </div>`
    : '';
}

function changeCompletedPage(dir) {
  reportsState.completedPage += dir;
  renderCompletedJobs(getFilteredAppts(reportsState.period));
}

// ── Top Services ─────────────────────────────────
function renderTopServices(appts) {
  const el = document.getElementById('reportsTopServices');
  const counts = {};
  appts.forEach(a => { counts[a.service_name] = (counts[a.service_name] || 0) + 1; });
  const sorted = Object.entries(counts).sort((a, b) => b[1] - a[1]).slice(0, 8);
  const max = sorted[0]?.[1] || 1;

  if (!sorted.length) { el.innerHTML = '<p class="no-data">No data yet</p>'; return; }

  const medals = ['🥇','🥈','🥉'];
  el.innerHTML = `<div class="top-services-list">
    ${sorted.map(([name, count], i) => `
      <div class="ts-row">
        <div class="ts-rank">${medals[i] || `#${i+1}`}</div>
        <div class="ts-name">${name}</div>
        <div class="ts-bar-track">
          <div class="ts-bar-fill" style="width:${((count/max)*100).toFixed(1)}%"></div>
        </div>
        <div class="ts-count">${count}</div>
      </div>`).join('')}
  </div>`;
}

// ── Products table (Reports view) ────────────────
function renderProductsTable() {
  const el = document.getElementById('reportsProductsBody');
  const count = document.getElementById('productsListedCount');
  const prods = [...S.products].sort((a, b) => new Date(b.created_at) - new Date(a.created_at));

  if (count) count.textContent = `${prods.length} product${prods.length !== 1 ? 's' : ''} total`;

  el.innerHTML = prods.length
    ? prods.map(p => `<tr>
        <td><strong>${p.name}</strong></td>
        <td><span class="cat-badge cat-${p.category}">${p.category}</span></td>
        <td>${fmt.price(p.price)}</td>
        <td>
          <span class="${p.stock > 10 ? 'stock-ok' : p.stock > 0 ? 'stock-low' : 'stock-out'}">
            ${p.stock > 0 ? p.stock + ' in stock' : 'Out of stock'}
          </span>
        </td>
        <td>${p.featured ? '<span class="badge-featured">⭐ Featured</span>' : '<span class="text-muted">—</span>'}</td>
        <td>${p.stock > 0 ? '<span class="badge badge-confirmed">Active</span>' : '<span class="badge badge-cancelled">Out of Stock</span>'}</td>
      </tr>`).join('')
    : '<tr><td colspan="6" class="loading-cell">No products listed yet</td></tr>';
}

// ── Products by Category chart ───────────────────
function renderProductsCategoryChart() {
  const el = document.getElementById('reportsProdChart');
  const colors = { parts:'#4488FF', accessories:'#00C97A', upgrades:'#FF9800', maintenance:'#FFD000' };
  const counts = {};
  S.products.forEach(p => { counts[p.category] = (counts[p.category] || 0) + 1; });
  const sorted = Object.entries(counts).sort((a, b) => b[1] - a[1]);
  const max = sorted[0]?.[1] || 1;
  const total = S.products.length || 1;

  el.innerHTML = `<div class="prod-cat-chart">
    ${sorted.map(([cat, count]) => {
      const color = colors[cat] || '#888';
      return `<div class="prod-cat-row">
        <div class="prod-cat-dot" style="background:${color}"></div>
        <div class="prod-cat-label">${cat}</div>
        <div class="prod-cat-bar-track">
          <div class="prod-cat-bar-fill" style="width:${((count/max)*100).toFixed(1)}%;background:${color}"></div>
        </div>
        <div class="prod-cat-stat">${count} <span class="text-muted">(${((count/total)*100).toFixed(0)}%)</span></div>
      </div>`;
    }).join('')}
  </div>`;
}

// ── Recently Added Products ──────────────────────
function renderNewProducts() {
  const el = document.getElementById('reportsNewProducts');
  const recent = [...S.products].sort((a, b) => new Date(b.created_at) - new Date(a.created_at)).slice(0, 6);

  el.innerHTML = recent.length
    ? `<div class="new-prod-list">
        ${recent.map(p => `
          <div class="new-prod-row">
            <div class="new-prod-icon">${p.featured ? '⭐' : '📦'}</div>
            <div class="new-prod-info">
              <div class="new-prod-name">${p.name}</div>
              <div class="new-prod-meta">${p.category} · ${fmt.price(p.price)}</div>
            </div>
            <div class="new-prod-date">${fmt.dt(p.created_at)}</div>
          </div>`).join('')}
      </div>`
    : '<p class="no-data">No products yet</p>';
}

// ── Stock Overview chart ─────────────────────────
function renderStockChart() {
  const el = document.getElementById('reportsStockChart');
  if (!S.products.length) { el.innerHTML = '<p class="no-data">No products yet</p>'; return; }

  const sorted = [...S.products].sort((a, b) => b.stock - a.stock);
  const max = sorted[0]?.stock || 1;

  el.innerHTML = `<div class="stock-chart">
    ${sorted.map(p => {
      const pct = max > 0 ? ((p.stock / max) * 100).toFixed(1) : 0;
      const color = p.stock > 10 ? '#00C97A' : p.stock > 0 ? '#FF9800' : '#FF4545';
      const label = p.stock > 10 ? 'ok' : p.stock > 0 ? 'low' : 'out';
      return `<div class="stock-row">
        <div class="stock-name" title="${p.name}">${p.name}</div>
        <div class="stock-bar-track">
          <div class="stock-bar-fill" style="width:${pct}%;background:${color}"></div>
        </div>
        <div class="stock-val stock-${label}">${p.stock}</div>
      </div>`;
    }).join('')}
  </div>`;
}

// ── Export menu (CSV / PDF choice) ────────────────
function toggleExportMenu(forceState) {
  const menu = document.getElementById('exportMenu');
  const isHidden = menu.classList.contains('hidden');
  const shouldOpen = forceState !== undefined ? forceState : isHidden;
  menu.classList.toggle('hidden', !shouldOpen);
}

document.addEventListener('click', e => {
  const wrap = document.getElementById('exportWrap');
  if (wrap && !wrap.contains(e.target)) {
    document.getElementById('exportMenu')?.classList.add('hidden');
  }
});

function reportsPeriodLabel() {
  const p = reportsState.period;
  if (p === 'custom') return `${reportsState.customFrom || '—'} to ${reportsState.customTo || '—'}`;
  const map = { 7: 'Last 7 Days', 30: 'Last 30 Days', 90: 'Last 90 Days', 365: 'This Year', 0: 'All Time' };
  return map[p] || `Last ${p} Days`;
}

// ── Export CSV ───────────────────────────────────
function exportReportsCSV() {
  toggleExportMenu(false);
  const appts = getFilteredAppts(reportsState.period);
  if (!appts.length) { toast('No records to export for this period.', 'error'); return; }
  if (!confirm(`Export ${appts.length} appointment record${appts.length === 1 ? '' : 's'} for "${reportsPeriodLabel()}" as CSV?`)) return;
  const rows = [['Booking Ref','Customer','Email','Phone','Motorcycle','Service','Category','Date','Time','Status','Created At']];
  appts.forEach(a => rows.push([
    a.booking_ref, a.customer_name, a.customer_email, a.customer_phone,
    `${a.motorcycle_brand} ${a.motorcycle_model}`, a.service_name, a.service_category,
    a.appointment_date, a.appointment_time, a.status,
    new Date(a.created_at).toLocaleString('en-PH')
  ]));
  const csv = rows.map(r => r.map(v => `"${(v||'').toString().replace(/"/g,'""')}"`).join(',')).join('\n');
  const blob = new Blob([csv], { type: 'text/csv' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a'); a.href = url;
  a.download = `rider-report-${new Date().toISOString().slice(0,10)}.csv`;
  a.click(); URL.revokeObjectURL(url);
  toast('Report exported as CSV!');
}

// ── Export PDF ───────────────────────────────────
function exportReportsPDF() {
  toggleExportMenu(false);

  if (!window.jspdf) {
    toast('PDF library failed to load. Check your connection and try again.', 'error');
    return;
  }

  const appts = getFilteredAppts(reportsState.period);
  if (!appts.length) { toast('No records to export for this period.', 'error'); return; }
  if (!confirm(`Export ${appts.length} appointment record${appts.length === 1 ? '' : 's'} for "${reportsPeriodLabel()}" as PDF?`)) return;

  const { jsPDF } = window.jspdf;
  const doc = new jsPDF();

  // Header
  doc.setFontSize(16);
  doc.setTextColor(20, 20, 20);
  doc.text('RIDER MOTORPARTS', 14, 17);
  doc.setFontSize(10);
  doc.setTextColor(120, 120, 120);
  doc.text('Service Report', 14, 23);
  doc.text(`Period: ${reportsPeriodLabel()}  •  Generated ${new Date().toLocaleString('en-PH')}`, 14, 29);

  // KPI summary strip
  const total = appts.length;
  const completed = appts.filter(a => a.status === 'completed').length;
  const cancelled = appts.filter(a => a.status === 'cancelled').length;
  const revenue = appts.filter(a => a.status === 'completed')
    .reduce((sum, a) => sum + (S.services.find(s => s.id === a.service_id)?.base_price || 0), 0);

  doc.setFontSize(9);
  doc.setTextColor(60, 60, 60);
  doc.text(`Total: ${total}   Completed: ${completed}   Cancelled: ${cancelled}   Est. Revenue: ${fmt.price(revenue)}`, 14, 36);

  doc.autoTable({
    startY: 41,
    head: [['Ref', 'Customer', 'Motorcycle', 'Service', 'Date', 'Time', 'Status']],
    body: appts.map(a => [
      a.booking_ref || '—',
      a.customer_name || '—',
      `${a.motorcycle_brand || ''} ${a.motorcycle_model || ''}`.trim() || '—',
      a.service_name || '—',
      fmt.date(a.appointment_date),
      fmt.time(a.appointment_time),
      a.status || '—',
    ]),
    styles: { fontSize: 8, cellPadding: 2.5 },
    headStyles: { fillColor: [255, 208, 0], textColor: [15, 15, 15], fontStyle: 'bold' },
    alternateRowStyles: { fillColor: [245, 245, 245] },
    margin: { left: 14, right: 14 },
  });

  doc.save(`rider-report-${new Date().toISOString().slice(0, 10)}.pdf`);
  toast('Report exported as PDF!');
}
