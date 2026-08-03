// ════════════════════════════════════════════════════════
// BOOKING FORM — multi-step navigation, per-step validation, live summary panel
// ════════════════════════════════════════════════════════

// ── MULTI-STEP FORM ───────────────────────────────────
function gotoStep(n) {
  for (let i = 1; i <= 4; i++) {
    const step = document.getElementById(`step${i}`);
    if (step) step.classList.toggle('active', i === n);
    const sidebar = document.querySelector(`.step[data-step="${i}"]`);
    if (sidebar) {
      sidebar.classList.toggle('active', i === n);
      sidebar.classList.toggle('done', i < n);
    }
  }
  state.currentStep = n;
  document.getElementById('bookingForm').scrollIntoView({ behavior: 'smooth', block: 'nearest' });
}

window.nextStep = function (from) {
  if (from === 1 && !validateStep1()) return;
  if (from === 2 && !validateStep2()) return;
  if (from === 3 && !validateStep3()) return;
  if (from === 4) { return; }

  if (from === 3) buildSummary();
  gotoStep(from + 1);
};

window.prevStep = function (from) {
  gotoStep(from - 1);
};

function validateStep1() {
  let ok = true;
  const name = document.getElementById('customerName').value.trim();
  const phone = document.getElementById('customerPhone').value.trim();
  clearError('errName'); clearError('errPhone');

  if (!name) { setError('errName', 'Full name is required.'); ok = false; }
  if (!phone) { setError('errPhone', 'Phone number is required.'); ok = false; }
  return ok;
}

function validateStep2() {
  let ok = true;
  const brand = document.getElementById('motosBrand').value;
  const model = getMotoModelValue();
  clearError('errBrand'); clearError('errModel');

  if (!brand) { setError('errBrand', 'Select your motorcycle brand.'); ok = false; }
  if (!model) { setError('errModel', 'Select or enter your motorcycle model.'); ok = false; }
  return ok;
}

function validateStep3() {
  clearError('errService');
  if (!state.selectedServiceId) {
    setError('errService', 'Please select a service.');
    return false;
  }
  return true;
}

function buildSummary() {
  const date = document.getElementById('apptDate').value;
  const time = document.getElementById('apptTime').value;

  document.getElementById('bookingSummary').innerHTML = `
    <div class="summary-title">📋 Booking Summary</div>
    <div class="summary-row">
      <span>Customer</span>
      <span>${document.getElementById('customerName').value}</span>
    </div>
    <div class="summary-row">
      <span>Motorcycle</span>
      <span>${document.getElementById('motosBrand').value} ${getMotoModelValue()} ${document.getElementById('motosYear').value || ''}</span>
    </div>
    <div class="summary-row">
      <span>Service</span>
      <span>${state.selectedServiceName}</span>
    </div>
    <div class="summary-row">
      <span>Category</span>
      <span>${state.selectedServiceCat}</span>
    </div>
    <div class="summary-row">
      <span>Duration</span>
      <span>~${state.selectedServiceDuration} minutes</span>
    </div>
    <div class="summary-row">
      <span>Date</span>
      <span>${formatDate(date)}</span>
    </div>
    <div class="summary-row">
      <span>Time</span>
      <span>${formatTime(time)}</span>
    </div>
    <div class="summary-row">
      <span>Base Price</span>
      <span style="color:var(--yellow);font-size:1.1rem">${formatPrice(state.selectedServicePrice)}</span>
    </div>
    ${mechanicState.selectedName ? `
    <div class="summary-row">
      <span>Mechanic</span>
      <span>${mechanicState.selectedName}</span>
    </div>` : ''}
  `;
}

// ── INPUT TRAPPING ─────────────────────────────────────
// Blocks invalid characters as the person types, instead of only
// catching them on submit. Each listener rewrites the field's value
// on every keystroke, so anything not allowed simply never appears.

// Name: letters (incl. accented) and spaces plus common name
// punctuation (period, hyphen, apostrophe) — e.g. "Ma. Dela Cruz-Reyes".
// No digits or other symbols.
document.getElementById('customerName').addEventListener('input', function () {
  this.value = this.value.replace(/[^\p{L}\s.'-]/gu, '');
});

// Phone: digits only, capped at 11 — PH mobile numbers are 09XXXXXXXXX.
document.getElementById('customerPhone').addEventListener('input', function () {
  this.value = this.value.replace(/\D/g, '').slice(0, 11);
});

// Motorcycle year: digits only, capped at 4. Field is type="text" (not
// type="number") specifically so this trapping works reliably — number
// inputs still allow typing "e", "+", "-", "." for scientific notation,
// and their .value goes blank mid-edit on anything not yet a valid number.
document.getElementById('motosYear').addEventListener('input', function () {
  this.value = this.value.replace(/\D/g, '').slice(0, 4);
});

