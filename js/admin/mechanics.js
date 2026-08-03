// ════════════════════════════════════════════════════════
// PIT CREW ROSTER — mechanics + duty schedule, Operation Management page "Pit Crew Roster" tab
// ════════════════════════════════════════════════════════

// ═══════════════════════════════════════════════════
// MECHANICS — PIT CREW ROSTER MODULE
// ═══════════════════════════════════════════════════

// ── LOAD ─────────────────────────────────────────────
async function loadMechanics() {
  const { data, error } = await window.db.from('mechanics').select('*').eq('archived', false).order('name');
  reportLoadError('Mechanics', error);
  S.mechanics = data || [];
  S.filteredMechanics = [...S.mechanics];
  populateDutyMechanicSelect();
}

async function loadDutySchedules() {
  const { data, error } = await window.db
    .from('mechanic_schedules')
    .select('*, mechanics(name, specialty)')
    .eq('archived', false)
    .order('schedule_date', { ascending: true });
  reportLoadError('Duty Schedule', error);
  S.dutySchedules = data || [];
  S.filteredDuty = [...S.dutySchedules];
}

// ── POPULATE SELECT ───────────────────────────────────
function populateDutyMechanicSelect() {
  const sel = document.getElementById('dutyMechanic');
  if (!sel) return;
  const active = S.mechanics.filter(m => m.active);
  sel.innerHTML = '<option value="">Select mechanic…</option>' +
    active.map(m => `<option value="${m.id}">${m.name}${m.specialty ? ' — ' + m.specialty : ''}</option>`).join('');
}

// ── RENDER: MECHANIC ROSTER ───────────────────────────
function renderMechanics() {
  const tbody = document.getElementById('mechanicsBody');
  const footer = document.getElementById('mechanicsFooter');
  const data = S.filteredMechanics;

  footer.textContent = `Showing ${data.length} of ${S.mechanics.length} mechanics`;

  tbody.innerHTML = data.length ? data.map(m => {
    const initials = m.name.split(' ').map(w => w[0]).join('').toUpperCase().slice(0, 2);
    return `
      <tr>
        <td>
          <div style="display:flex;align-items:center;gap:0.75rem">
            <div style="width:36px;height:36px;border-radius:50%;background:var(--yellow);color:#000;display:flex;align-items:center;justify-content:center;font-weight:700;font-size:0.8rem;flex-shrink:0">${initials}</div>
            <span style="font-weight:600">${m.name}</span>
          </div>
        </td>
        <td>${m.specialty || '<span class="text-muted">—</span>'}</td>
        <td>
          <span class="badge ${m.active ? 'badge-confirmed' : 'badge-cancelled'}">${m.active ? 'Active' : 'Inactive'}</span>
        </td>
        <td>
          <div style="display:flex;gap:0.5rem;flex-wrap:wrap">
            <button class="btn-sm" onclick="toggleMechanicStatus('${m.id}', ${m.active})">${m.active ? '⏸ Deactivate' : '▶ Activate'}</button>
            <button class="btn-sm btn-archive-sm" onclick="archiveMechanic('${m.id}', '${m.name.replace(/'/g, "\\'")}')">📦</button>
          </div>
        </td>
      </tr>`;
  }).join('') : '<tr><td colspan="4" class="loading-cell">No mechanics in the roster yet.</td></tr>';
}

function filterMechanics() {
  const q = document.getElementById('mechSearch').value.toLowerCase();
  S.filteredMechanics = S.mechanics.filter(m =>
    !q ||
    m.name.toLowerCase().includes(q) ||
    (m.specialty || '').toLowerCase().includes(q)
  );
  renderMechanics();
}

// ── RENDER: DUTY SCHEDULE ─────────────────────────────
function renderDutySchedule() {
  const tbody = document.getElementById('dutyBody');
  const footer = document.getElementById('dutyFooter');
  const data = S.filteredDuty;

  footer.textContent = `Showing ${data.length} of ${S.dutySchedules.length} assignments`;

  tbody.innerHTML = data.length ? data.map(d => {
    const mech = d.mechanics || {};
    const initials = (mech.name || '?').split(' ').map(w => w[0]).join('').toUpperCase().slice(0, 2);
    return `
      <tr>
        <td style="font-weight:600">${fmt.date(d.schedule_date)}</td>
        <td>
          <div style="display:flex;align-items:center;gap:0.6rem">
            <div style="width:30px;height:30px;border-radius:50%;background:var(--yellow);color:#000;display:flex;align-items:center;justify-content:center;font-weight:700;font-size:0.75rem;flex-shrink:0">${initials}</div>
            <span>${mech.name || '—'}</span>
          </div>
        </td>
        <td>${mech.specialty || '<span class="text-muted">—</span>'}</td>
        <td>
          <button class="btn-sm btn-archive-sm" onclick="archiveDuty('${d.id}')">📦 Archive</button>
        </td>
      </tr>`;
  }).join('') : '<tr><td colspan="4" class="loading-cell">No duty assignments yet.</td></tr>';
}

function filterDutySchedule() {
  const q = document.getElementById('dutyFilterDate').value;
  S.filteredDuty = q
    ? S.dutySchedules.filter(d => d.schedule_date === q)
    : [...S.dutySchedules];
  renderDutySchedule();
}

// ── ADD MECHANIC ──────────────────────────────────────
async function addMechanic() {
  const name = document.getElementById('mechName').value.trim();
  const specialty = document.getElementById('mechSpecialty').value.trim() || null;

  if (!name) { toast('Mechanic name is required', 'error'); return; }

  const { data, error } = await window.db
    .from('mechanics')
    .insert([{ name, specialty, active: true }])
    .select().single();

  if (error) { toast('Failed to add mechanic: ' + error.message, 'error'); return; }

  S.mechanics.push(data);
  S.filteredMechanics = [...S.mechanics];
  document.getElementById('mechName').value = '';
  document.getElementById('mechSpecialty').value = '';
  populateDutyMechanicSelect();
  renderMechanics();
  toast(`${data.name} added to the roster!`);
}

// ── TOGGLE ACTIVE STATUS ──────────────────────────────
async function toggleMechanicStatus(id, currentActive) {
  const { error } = await window.db
    .from('mechanics')
    .update({ active: !currentActive })
    .eq('id', id);

  if (error) { toast('Update failed', 'error'); return; }

  const mech = S.mechanics.find(m => m.id === id);
  if (mech) mech.active = !currentActive;
  S.filteredMechanics = [...S.mechanics];
  populateDutyMechanicSelect();
  renderMechanics();
  toast(`Mechanic ${!currentActive ? 'activated' : 'deactivated'}`);
}

// ── ARCHIVE MECHANIC ───────────────────────────────────
async function archiveMechanic(id, name) {
  if (!confirm(`Archive ${name} from the roster? This will also archive their duty assignments. You can restore them anytime from Archive Inventory.`)) return;

  const { error } = await window.db.from('mechanics').update({ archived: true }).eq('id', id);
  if (error) { toast('Failed to archive mechanic', 'error'); return; }

  // Mirror the old cascade behavior: archive their duty assignments too
  await window.db.from('mechanic_schedules').update({ archived: true }).eq('mechanic_id', id);

  S.mechanics = S.mechanics.filter(m => m.id !== id);
  S.filteredMechanics = [...S.mechanics];
  S.dutySchedules = S.dutySchedules.filter(d => d.mechanic_id !== id);
  S.filteredDuty = [...S.dutySchedules];
  populateDutyMechanicSelect();
  renderMechanics();
  renderDutySchedule();
  refreshArchiveCount();
  toast(`${name} archived from roster`);
}

// ── ASSIGN DUTY ───────────────────────────────────────
async function assignDuty() {
  const date = document.getElementById('dutyDate').value;
  const mechId = document.getElementById('dutyMechanic').value;

  if (!date) { toast('Please select a date', 'error'); return; }
  if (!mechId) { toast('Please select a mechanic', 'error'); return; }

  // Check for duplicate
  const dup = S.dutySchedules.find(d => d.mechanic_id === mechId && d.schedule_date === date);
  if (dup) { toast('This mechanic is already assigned to that date', 'warning'); return; }

  const { data, error } = await window.db
    .from('mechanic_schedules')
    .insert([{ mechanic_id: mechId, schedule_date: date }])
    .select('*, mechanics(name, specialty)')
    .single();

  if (error) { toast('Failed to assign duty: ' + error.message, 'error'); return; }

  S.dutySchedules.push(data);
  S.dutySchedules.sort((a, b) => a.schedule_date.localeCompare(b.schedule_date));
  S.filteredDuty = [...S.dutySchedules];
  document.getElementById('dutyDate').value = '';
  document.getElementById('dutyMechanic').value = '';
  renderDutySchedule();
  toast(`${data.mechanics.name} assigned on ${fmt.date(date)}!`);
}

// ── ARCHIVE DUTY ───────────────────────────────────────
async function archiveDuty(id) {
  if (!confirm('Archive this duty assignment? You can restore it anytime from Archive Inventory.')) return;

  const { error } = await window.db.from('mechanic_schedules').update({ archived: true }).eq('id', id);
  if (error) { toast('Failed to archive assignment', 'error'); return; }

  S.dutySchedules = S.dutySchedules.filter(d => d.id !== id);
  S.filteredDuty = [...S.dutySchedules];
  renderDutySchedule();
  refreshArchiveCount();
  toast('Duty assignment archived');
}
