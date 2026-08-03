// ════════════════════════════════════════════════════════
// APPOINTMENTS — list, filters, status changes, detail modal, archive
// ════════════════════════════════════════════════════════

async function loadAppointments() {
  const { data, error } = await window.db.from('appointments').select('*').eq('archived', false).order('created_at', { ascending: false });
  reportLoadError('Appointments', error);
  S.appointments = data || [];
  S.filteredAppts = [...S.appointments];
  // Update pending badge
  const pending = S.appointments.filter(a => a.status === 'pending').length;
  const badge = document.getElementById('pendingBadge');
  if (pending > 0) { badge.textContent = pending; badge.classList.add('show'); }
}

// ── APPOINTMENTS ─────────────────────────────────────
function renderAppointments() {
  const tbody = document.getElementById('apptBody');
  const data = S.filteredAppts;
  document.getElementById('apptFooter').textContent = `Showing ${data.length} of ${S.appointments.length} appointments`;

  tbody.innerHTML = data.length
    ? data.map(a => `<tr>
        <td><span class="ref-code">${a.booking_ref || '—'}</span></td>
        <td>
          <div style="font-weight:600">${a.customer_name}</div>
          <div class="text-sm text-muted">${a.customer_email || '—'}</div>
        </td>
        <td class="text-sm">${a.customer_phone}</td>
        <td class="text-sm">${a.motorcycle_brand} ${a.motorcycle_model} ${a.motorcycle_year || ''}</td>
        <td>
          <div style="font-size:0.85rem">${a.service_name}</div>
          <div class="text-sm text-muted">${a.service_category}</div>
        </td>
        <td class="text-sm">${fmt.date(a.appointment_date)}<br><span class="text-muted">${fmt.time(a.appointment_time)}</span></td>
        <td class="text-sm">${a.mechanic_name ? `<span style="display:flex;align-items:center;gap:0.4rem"><span style="width:22px;height:22px;border-radius:50%;background:var(--yellow);color:#000;font-size:0.65rem;font-weight:700;display:inline-flex;align-items:center;justify-content:center;flex-shrink:0">${a.mechanic_name.split(' ').map(w=>w[0]).join('').toUpperCase().slice(0,2)}</span>${a.mechanic_name}</span>` : '<span class="text-muted">—</span>'}</td>
        <td>
          <select class="status-select" onchange="updateApptStatus('${a.id}', this.value)">
            ${['pending','confirmed','in_progress','completed','cancelled'].map(s =>
              `<option value="${s}" ${a.status===s?'selected':''}>${s.replace('_',' ')}</option>`
            ).join('')}
          </select>
        </td>
        <td>
          <div class="action-btns">
            <button class="btn-icon" onclick="viewApptDetails('${a.id}')">👁 View</button>
            <button class="btn-icon archive" onclick="archiveAppt('${a.id}')" title="Archive">📦</button>
          </div>
        </td>
      </tr>`).join('')
    : '<tr><td colspan="9" class="loading-cell">No appointments found</td></tr>';
}

function filterAppts() {
  const q = document.getElementById('apptSearch').value.toLowerCase();
  const status = document.getElementById('apptStatusFilter').value;
  const cat = document.getElementById('apptCatFilter').value;
  S.filteredAppts = S.appointments.filter(a => {
    const matchQ = !q || [a.customer_name, a.booking_ref, a.motorcycle_brand, a.motorcycle_model, a.service_name].some(f => f?.toLowerCase().includes(q));
    const matchS = !status || a.status === status;
    const matchC = !cat || a.service_category === cat;
    return matchQ && matchS && matchC;
  });
  renderAppointments();
}

async function updateApptStatus(id, status) {
  const { error } = await window.db.from('appointments').update({ status }).eq('id', id);
  if (error) { toast('Failed to update status', 'error'); return; }
  const appt = S.appointments.find(a => a.id === id);
  if (appt) appt.status = status;
  S.filteredAppts = S.filteredAppts.map(a => a.id === id ? { ...a, status } : a);
  toast('Status updated successfully');
  buildDashboard();
  const pending = S.appointments.filter(a => a.status === 'pending').length;
  const badge = document.getElementById('pendingBadge');
  badge.textContent = pending; badge.classList.toggle('show', pending > 0);
  if (status !== 'pending') removeNotifForAppt(id);
}

function viewApptDetails(id) {
  const a = S.appointments.find(x => x.id === id);
  if (!a) return;
  document.getElementById('modalTitle').textContent = 'Appointment Details';
  document.getElementById('modalBody').innerHTML = `
    <div style="display:grid;gap:0.7rem">
      ${row('Booking Ref', `<span class="ref-code">${a.booking_ref}</span>`)}
      ${row('Status', statusBadge(a.status))}
      ${row('Customer', a.customer_name)}
      ${row('Email', a.customer_email || '—')}
      ${row('Phone', a.customer_phone)}
      ${row('Motorcycle', `${a.motorcycle_brand} ${a.motorcycle_model} ${a.motorcycle_year || ''}`)}
      ${a.motorcycle_plate ? row('Plate', a.motorcycle_plate) : ''}
      ${row('Service', a.service_name)}
      ${row('Category', a.service_category)}
      ${row('Date', fmt.date(a.appointment_date))}
      ${row('Time', fmt.time(a.appointment_time))}
      ${a.mechanic_name ? row('Mechanic', '🔧 ' + a.mechanic_name) : ''}
      ${a.additional_notes ? row('Notes', a.additional_notes) : ''}
      ${row('Booked On', fmt.dt(a.created_at))}
    </div>`;
  document.getElementById('modalFooter').innerHTML = `
    <button class="modal-btn secondary" onclick="closeModal()">Close</button>`;
  openModal();
}

function row(label, value) {
  return `<div style="display:flex;justify-content:space-between;padding:0.5rem 0;border-bottom:1px solid var(--steel);gap:1rem">
    <span style="color:var(--text-muted);font-size:0.85rem;font-family:var(--font-cond);text-transform:uppercase;letter-spacing:0.08em;flex-shrink:0">${label}</span>
    <span style="font-size:0.9rem;text-align:right">${value}</span>
  </div>`;
}

async function archiveAppt(id) {
  if (!confirm('Archive this appointment? You can restore it anytime from Archive Inventory.')) return;
  const { error } = await window.db.from('appointments').update({ archived: true }).eq('id', id);
  if (error) { toast('Failed to archive appointment', 'error'); return; }
  S.appointments = S.appointments.filter(a => a.id !== id);
  S.filteredAppts = S.filteredAppts.filter(a => a.id !== id);
  renderAppointments(); buildDashboard();
  refreshArchiveCount();
  toast('Appointment archived');
}

