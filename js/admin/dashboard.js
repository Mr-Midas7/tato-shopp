// ════════════════════════════════════════════════════════
// DASHBOARD — KPI cards + charts on the main landing page
// ════════════════════════════════════════════════════════

// ── DASHBOARD ────────────────────────────────────────
function buildDashboard() {
  const appts = S.appointments;
  const uniquePhones = [...new Set(appts.map(a => a.customer_phone))];

  document.getElementById('statTotal').textContent = appts.length;
  document.getElementById('statPending').textContent = appts.filter(a => a.status === 'pending').length;
  document.getElementById('statCompleted').textContent = appts.filter(a => a.status === 'completed').length;
  document.getElementById('statCustomers').textContent = uniquePhones.length;
  document.getElementById('statServices').textContent = S.services.filter(s => s.active).length;
  document.getElementById('statProducts').textContent = S.products.length;

  buildServiceChart();
  buildStatusChart();
  buildRecentTable();
}

function buildServiceChart() {
  const counts = {};
  S.appointments.forEach(a => { counts[a.service_name] = (counts[a.service_name] || 0) + 1; });
  const sorted = Object.entries(counts).sort((a,b) => b[1] - a[1]).slice(0, 6);
  const max = sorted[0]?.[1] || 1;
  const html = sorted.length
    ? sorted.map(([name, count]) => `
        <div class="chart-bar-row">
          <div class="chart-bar-label" title="${name}">${name}</div>
          <div class="chart-bar-track">
            <div class="chart-bar-fill" style="width:${(count/max*100).toFixed(1)}%">
              <span class="chart-bar-val">${count}</span>
            </div>
          </div>
        </div>`).join('')
    : '<p style="color:var(--text-muted);font-size:0.9rem">No data yet</p>';
  document.getElementById('serviceChart').innerHTML = html;
}

function buildStatusChart() {
  const statusColors = { pending: '#FF9800', confirmed: '#FFD000', in_progress: '#4488FF', completed: '#00C97A', cancelled: '#FF4545' };
  const counts = { pending: 0, confirmed: 0, in_progress: 0, completed: 0, cancelled: 0 };
  S.appointments.forEach(a => { if (counts[a.status] !== undefined) counts[a.status]++; });
  const total = S.appointments.length || 1;
  const rows = Object.entries(counts).map(([status, count]) => `
    <div class="status-pie-row">
      <div class="status-dot" style="background:${statusColors[status]}"></div>
      <div class="status-pie-label">${status.replace('_',' ')}</div>
      <div class="status-pie-bar"><div class="status-pie-fill" style="width:${(count/total*100).toFixed(1)}%;background:${statusColors[status]}"></div></div>
      <div class="status-pie-val">${count}</div>
    </div>`).join('');
  document.getElementById('statusChart').innerHTML = `<div class="status-pie">${rows}</div>`;
}

function buildRecentTable() {
  const recent = S.appointments.slice(0, 8);
  document.getElementById('recentBody').innerHTML = recent.length
    ? recent.map(a => `<tr>
        <td><span class="ref-code">${a.booking_ref || '—'}</span></td>
        <td>${a.customer_name}</td>
        <td class="text-sm text-muted">${a.motorcycle_brand} ${a.motorcycle_model}</td>
        <td class="text-sm">${a.service_name}</td>
        <td class="text-sm">${fmt.date(a.appointment_date)}</td>
        <td>${statusBadge(a.status)}</td>
        <td><button class="btn-icon" onclick="switchPage('appointments');setTimeout(()=>viewApptDetails('${a.id}'),100)">👁 View</button></td>
      </tr>`).join('')
    : '<tr><td colspan="6" class="loading-cell">No appointments yet</td></tr>';
}

