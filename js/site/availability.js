// ════════════════════════════════════════════════════════
// AVAILABILITY — schedule blocks (admin-blocked dates/times) + live time-slot refresh + min-date setup
// ════════════════════════════════════════════════════════

// ── SCHEDULE BLOCKS (customer-facing) ─────────────────
const scheduleBlocks = { days: new Set(), times: {} }; // times: { 'YYYY-MM-DD': Set(['08:00','09:00',...]) }

async function loadScheduleBlocks() {
  try {
    const { data } = await window.db.from('schedule_blocks').select('block_date, block_type, block_time').eq('archived', false);
    (data || []).forEach(b => {
      const d = b.block_date;
      if (b.block_type === 'day') {
        scheduleBlocks.days.add(d);
      } else if (b.block_type === 'time' && b.block_time) {
        if (!scheduleBlocks.times[d]) scheduleBlocks.times[d] = new Set();
        scheduleBlocks.times[d].add(b.block_time.slice(0, 5)); // normalize to HH:MM
      }
    });
  } catch (e) {
    console.warn('Could not load schedule blocks:', e);
  }
}

async function refreshTimeSlots(dateStr) {
  const select = document.getElementById('apptTime');
  if (!select) return;
  const ALL_SLOTS = [
    { value: '08:00', label: '8:00 AM' },
    { value: '09:00', label: '9:00 AM' },
    { value: '10:00', label: '10:00 AM' },
    { value: '11:00', label: '11:00 AM' },
    { value: '13:00', label: '1:00 PM' },
    { value: '14:00', label: '2:00 PM' },
    { value: '15:00', label: '3:00 PM' },
    { value: '16:00', label: '4:00 PM' },
  ];
  const dayBlocked = scheduleBlocks.days.has(dateStr);
  const timeBlocked = scheduleBlocks.times[dateStr] || new Set();

  // ── OVERBOOKING FIX: fetch already-booked slots from appointments table ──
  let bookedTimes = new Set();
  try {
    const { data: bookedRows } = await window.db
      .from('appointments')
      .select('appointment_time')
      .eq('appointment_date', dateStr)
      .eq('archived', false)
      .not('status', 'eq', 'cancelled');
    if (bookedRows) {
      bookedRows.forEach(r => bookedTimes.add(r.appointment_time.slice(0, 5)));
    }
  } catch (e) {
    console.warn('Could not fetch booked slots:', e);
  }

  select.innerHTML = '<option value="">Select a time</option>';
  let hasAvailable = false;
  ALL_SLOTS.forEach(slot => {
    const blocked = dayBlocked || timeBlocked.has(slot.value) || bookedTimes.has(slot.value);
    const opt = document.createElement('option');
    opt.value = blocked ? '' : slot.value;
    opt.textContent = blocked ? `${slot.label} — Unavailable` : slot.label;
    opt.disabled = blocked;
    if (blocked) opt.style.color = '#888';
    else hasAvailable = true;
    select.appendChild(opt);
  });
  if (!hasAvailable) {
    select.innerHTML = '<option value="" disabled>No available times for this day</option>';
  }
}

// ── SET MIN DATE FOR BOOKING ──────────────────────────
(function setMinDate() {
  const input = document.getElementById('apptDate');
  if (!input) return;
  const tomorrow = new Date();
  tomorrow.setDate(tomorrow.getDate() + 1);
  input.min = tomorrow.toISOString().split('T')[0];
  input.addEventListener('change', async function () {
    const val = this.value;
    if (!val) return;
    // Check if whole day is blocked
    if (scheduleBlocks.days.has(val)) {
      showToast('This date is fully booked / unavailable. Please choose another day.', 'error');
      this.value = '';
      return;
    }
    // Refresh time slots for new date
    refreshTimeSlots(val);
    // Load on-duty mechanics for this date
    loadMechanicsForDate(val);
    // Keep the summary panel in sync if it's already been shown
    buildSummary();
  });
})();

// Time slot selection also needs to refresh the summary panel —
// innerHTML on the <select> is replaced by refreshTimeSlots() above,
// but the <select> element itself (and this listener) persists.
// Wrapped in an arrow function (not passed as a bare reference) so
// `buildSummary` — defined later in booking-form.js — is only looked
// up when the event actually fires, not at script-load time.
document.getElementById('apptTime')?.addEventListener('change', () => buildSummary());

