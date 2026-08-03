// ════════════════════════════════════════════════════════
// BOOKING LOOKUP — reset form, search by reference code, cancel an existing booking
// ════════════════════════════════════════════════════════

window.newBooking = function () {
  // Reset form
  ['customerName','customerPhone',
   'motosModelOther','motosYear','motosPlate',
   'additionalNotes','apptDate'].forEach(id => {
    const el = document.getElementById(id);
    if (el) el.value = '';
  });
  document.getElementById('motosBrand').value = '';
  populateMotoModels('');
  document.getElementById('apptTime').value = '';

  state.selectedServiceId = null;
  state.selectedServiceName = null;
  state.selectedServiceCat = null;
  state.selectedServicePrice = null;

  document.querySelectorAll('.form-step').forEach(s => s.classList.remove('active'));
  gotoStep(1);
  document.getElementById('step1').classList.add('active');
  document.getElementById('book').scrollIntoView({ behavior: 'smooth' });
};

// ── LOOKUP BOOKING ─────────────────────────────────────
window.lookupBooking = async function () {
  const input = document.getElementById('lookupInput').value.trim();
  if (!input) {
    showToast('Enter your booking reference.', 'error');
    return;
  }

  setLoading('lookupText', 'lookupSpinner', true);
  const resultDiv = document.getElementById('lookupResult');
  const lookupBox = document.getElementById('lookupBox');

  // Expand the result column and show a loading state right away — the
  // form slides left into the two-column layout on the very first search,
  // and stays expanded for any searches after that (no snapping back and
  // forth between searches).
  lookupBox.classList.add('has-result');
  resultDiv.innerHTML = '<div class="lookup-loading"><span class="spinner"></span> Searching…</div>';

  try {
    const { data, error } = await window.db
      .from('appointments')
      .select('*')
      .eq('booking_ref', input.toUpperCase())
      .order('created_at', { ascending: false })
      .limit(5);
    if (error) throw error;

    if (!data || !data.length) {
      resultDiv.innerHTML = '<div class="lookup-err">No appointment found with that reference code.</div>';
      return;
    }

    resultDiv.innerHTML = data.map(appt => `
      <div class="lookup-result-card">
        <div style="display:flex;justify-content:space-between;align-items:center;flex-wrap:wrap;gap:0.5rem;margin-bottom:1rem">
          <h4>🏍️ ${appt.motorcycle_brand} ${appt.motorcycle_model}</h4>
          <span class="status-badge status-${appt.status}">${appt.status.replace('_', ' ')}</span>
        </div>
        <div class="summary-row"><span>Booking Ref</span><span style="color:var(--yellow);font-weight:700">${appt.booking_ref}</span></div>
        <div class="summary-row"><span>Customer</span><span>${appt.customer_name}</span></div>
        <div class="summary-row"><span>Service</span><span>${appt.service_name}</span></div>
        <div class="summary-row"><span>Date</span><span>${formatDate(appt.appointment_date)}</span></div>
        <div class="summary-row"><span>Time</span><span>${formatTime(appt.appointment_time)}</span></div>
        <div class="summary-row"><span>Plate</span><span>${appt.motorcycle_plate || 'N/A'}</span></div>
        <div class="summary-row"><span>Year</span><span>${appt.motorcycle_year || 'N/A'}</span></div>
        ${appt.mechanic_name ? `<div class="summary-row"><span>Mechanic</span><span>🔧 ${appt.mechanic_name}</span></div>` : ''}
        ${appt.additional_notes ? `<div class="summary-row"><span>Notes</span><span>${appt.additional_notes}</span></div>` : ''}
        <div class="summary-row"><span>Booked On</span><span>${new Date(appt.created_at).toLocaleDateString('en-PH')}</span></div>
        ${['pending','confirmed'].includes(appt.status) ? `
        <div style="margin-top:1.25rem">
          <button class="btn-cancel-booking" id="cancelBtn-${appt.id}" onclick="cancelBooking('${appt.id}', '${appt.booking_ref}')">
            ✕ Cancel Appointment
          </button>
        </div>` : appt.status === 'cancelled' ? `
        <div style="margin-top:1rem;padding:0.6rem 1rem;background:rgba(220,50,50,0.08);border-radius:8px;font-size:0.85rem;color:#e55;text-align:center">
          This appointment has been cancelled.
        </div>` : ''}
      </div>
    `).join('');

  } catch (err) {
    console.error('Lookup error:', err);
    if (SUPABASE_URL === 'YOUR_SUPABASE_URL_HERE') {
      resultDiv.innerHTML = '<div class="lookup-err">Demo mode: Connect Supabase to enable real booking lookups.</div>';
    } else {
      resultDiv.innerHTML = '<div class="lookup-err">Error fetching booking. Please try again.</div>';
    }
  } finally {
    document.getElementById('lookupText').textContent = 'Search';
    document.getElementById('lookupSpinner').classList.add('hidden');
    const btn = document.querySelector('#lookup .btn-primary');
    if (btn) btn.disabled = false;
  }
};

// Allow Enter key on lookup input
document.getElementById('lookupInput').addEventListener('keydown', function (e) {
  if (e.key === 'Enter') lookupBooking();
});

// ── CANCEL BOOKING (user-facing) ───────────────────────
window.cancelBooking = async function (id, ref) {
  if (!confirm(`Are you really sure you want to cancel appointment ${ref}?\n\nThis cannot be undone.`)) return;

  const btn = document.getElementById(`cancelBtn-${id}`);
  if (btn) { btn.disabled = true; btn.textContent = 'Cancelling…'; }

  try {
    const { error } = await window.db
      .from('appointments')
      .update({ status: 'cancelled' })
      .eq('id', id);

    if (error) throw error;

    showToast('Your appointment has been cancelled.', 'warning', 5000);
    // Re-run the lookup to refresh the displayed status
    lookupBooking();

  } catch (err) {
    console.error('Cancel error:', err);
    showToast('Could not cancel. Please contact us directly.', 'error');
    if (btn) { btn.disabled = false; btn.textContent = '✕ Cancel Appointment'; }
  }
};

