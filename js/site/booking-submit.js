// ════════════════════════════════════════════════════════
// BOOKING SUBMIT — inserts the appointment directly into Supabase (no backend), slot-conflict check
// ════════════════════════════════════════════════════════

// ── SUBMIT BOOKING ─────────────────────────────────────
window.submitBooking = async function () {
  const date = document.getElementById('apptDate').value;
  const time = document.getElementById('apptTime').value;
  clearError('errDate'); clearError('errTime');

  let ok = true;
  if (!date) { setError('errDate', 'Select an appointment date.'); ok = false; }
  if (!time) { setError('errTime', 'Select a time slot.'); ok = false; }
  if (!ok) return;

  setLoading('submitBtn', 'submitSpinner', true);
  document.getElementById('submitText').textContent = 'Booking...';

  const payload = {
    customer_name: document.getElementById('customerName').value.trim(),
    customer_phone: document.getElementById('customerPhone').value.trim(),
    motorcycle_brand: document.getElementById('motosBrand').value,
    motorcycle_model: getMotoModelValue(),
    motorcycle_year: parseInt(document.getElementById('motosYear').value) || null,
    motorcycle_plate: document.getElementById('motosPlate').value.trim() || null,
    service_id: state.usingFallbackServices ? null : state.selectedServiceId,
    service_name: state.selectedServiceName,
    service_category: state.selectedServiceCat,
    appointment_date: date,
    appointment_time: time,
    additional_notes: document.getElementById('additionalNotes').value.trim() || null,
    mechanic_id: mechanicState.selectedId || null,
    mechanic_name: mechanicState.selectedName || null,
    status: 'pending',
  };

  // Basic required-field guard (mirrors what the old serverless function validated)
  const required = ['customer_name', 'customer_phone', 'motorcycle_brand', 'motorcycle_model', 'service_name', 'service_category', 'appointment_date', 'appointment_time'];
  const missing = required.find(f => !payload[f]);
  if (missing) {
    showToast('Please complete all required fields before booking.', 'error');
    setLoading('submitBtn', 'submitSpinner', false);
    document.getElementById('submitText').textContent = 'Confirm Booking';
    return;
  }

  try {
    // Check for conflicting appointments (same slot, not cancelled, not archived)
    const { data: existing, error: checkError } = await window.db
      .from('appointments')
      .select('id')
      .eq('appointment_date', payload.appointment_date)
      .eq('appointment_time', payload.appointment_time)
      .eq('archived', false)
      .not('status', 'eq', 'cancelled');

    if (checkError) throw checkError;

    if (existing && existing.length >= 3) {
      showToast('Sorry, that slot was just taken. Please choose another time.', 'error');
      setLoading('submitBtn', 'submitSpinner', false);
      document.getElementById('submitText').textContent = 'Confirm Booking';
      await refreshTimeSlots(date);
      return;
    }

    // booking_ref is generated automatically by a DB trigger (see supabase/schema.sql)
    const { data, error } = await window.db
      .from('appointments')
      .insert([payload])
      .select()
      .single();

    if (error) throw error;

    // Show success
    const ref = data.booking_ref || 'RMP-' + Math.random().toString(36).substr(2, 8).toUpperCase();
    document.getElementById('successRef').textContent = ref;
    document.querySelectorAll('.form-step').forEach(s => s.classList.remove('active'));
    document.getElementById('stepSuccess').classList.add('active');
    showToast('Appointment booked! We\'ll contact you via phone to confirm. 🏍️', 'success', 6000);

  } catch (err) {
    console.error('Booking error:', err);

    // Demo mode: show success anyway with fake ref
    if (SUPABASE_URL === 'YOUR_SUPABASE_URL_HERE') {
      const fakeRef = 'RMP-' + Math.random().toString(36).substr(2, 8).toUpperCase();
      document.getElementById('successRef').textContent = fakeRef;
      document.querySelectorAll('.form-step').forEach(s => s.classList.remove('active'));
      document.getElementById('stepSuccess').classList.add('active');
      showToast('Demo mode: Booking simulated! Connect Supabase to save real data.', 'success', 6000);
    } else {
      showToast(err.message || 'Booking failed. Please try again.', 'error');
    }
  } finally {
    setLoading('submitBtn', 'submitSpinner', false);
    document.getElementById('submitText').textContent = 'Confirm Booking';
  }
};

// ── RESET BOOKING ─────────────────────────────────────
