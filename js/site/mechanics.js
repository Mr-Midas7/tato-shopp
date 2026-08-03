// ════════════════════════════════════════════════════════
// MECHANIC PICKER — shows on-duty mechanics for the selected booking date, customer-facing
// ════════════════════════════════════════════════════════

// ── MECHANIC PICKER (customer-facing) ─────────────────
const mechanicState = {
  selectedId: null,
  selectedName: null,
};

async function loadMechanicsForDate(dateStr) {
  const section = document.getElementById('mechanicPickerSection');
  const grid = document.getElementById('mechanicPickerGrid');
  if (!section || !grid) return;

  // Reset selection
  mechanicState.selectedId = null;
  mechanicState.selectedName = null;

  try {
    const { data } = await window.db
      .from('mechanic_schedules')
      .select('mechanic_id, mechanics!inner(id, name, specialty)')
      .eq('schedule_date', dateStr)
      .eq('archived', false)
      .eq('mechanics.archived', false);

    const mechanics = (data || []).map(row => row.mechanics).filter(Boolean);

    if (mechanics.length === 0) {
      section.style.display = 'none';
      return;
    }

    section.style.display = 'block';
    grid.innerHTML = mechanics.map(m => {
      const initials = m.name.split(' ').map(w => w[0]).join('').toUpperCase().slice(0, 2);
      return `
        <div class="mechanic-card" id="mechCard-${m.id}" onclick="selectMechanic('${m.id}', '${m.name.replace(/'/g, "\\'")}')">
          <div class="mechanic-avatar">${initials}</div>
          <div class="mechanic-info">
            <strong>${m.name}</strong>
            <span>${m.specialty || 'General Mechanic'}</span>
          </div>
          <div class="mechanic-check" id="mechCheck-${m.id}">✓</div>
        </div>`;
    }).join('');

  } catch (e) {
    console.warn('Could not load mechanics for date:', e);
    section.style.display = 'none';
  }
}

window.selectMechanic = function (id, name) {
  // Deselect all
  document.querySelectorAll('.mechanic-card').forEach(c => c.classList.remove('selected'));
  document.querySelectorAll('.mechanic-check').forEach(c => c.classList.remove('visible'));

  if (mechanicState.selectedId === id) {
    // Toggle off
    mechanicState.selectedId = null;
    mechanicState.selectedName = null;
  } else {
    mechanicState.selectedId = id;
    mechanicState.selectedName = name;
    document.getElementById(`mechCard-${id}`).classList.add('selected');
    document.getElementById(`mechCheck-${id}`).classList.add('visible');
  }
  buildSummary();
};

