// ════════════════════════════════════════════════════════
// CUSTOMERS — derived customer list + booking history drawer
// ════════════════════════════════════════════════════════

// ── CUSTOMERS ────────────────────────────────────────
function renderCustomers() {
  // Build unique customer list from appointments (phone is the unique key — email is optional/no longer collected)
  const map = {};
  S.appointments.forEach(a => {
    if (!map[a.customer_phone]) {
      map[a.customer_phone] = {
        name: a.customer_name, phone: a.customer_phone,
        motorcycle: `${a.motorcycle_brand} ${a.motorcycle_model}`,
        bookings: 0, lastBooking: a.created_at, latestStatus: a.status,
      };
    }
    map[a.customer_phone].bookings++;
    if (new Date(a.created_at) > new Date(map[a.customer_phone].lastBooking)) {
      map[a.customer_phone].lastBooking = a.created_at;
      map[a.customer_phone].latestStatus = a.status;
    }
  });
  S.customers = Object.values(map);
  S.filteredCustomers = [...S.customers];
  renderCustomerTable();
}

function renderCustomerTable() {
  document.getElementById('customersBody').innerHTML = S.filteredCustomers.length
    ? S.filteredCustomers.map(c => `<tr>
        <td>
          <div style="display:flex;align-items:center;gap:0.6rem">
            <div style="width:34px;height:34px;border-radius:50%;background:var(--yellow-dim);border:1px solid var(--yellow-border);display:flex;align-items:center;justify-content:center;font-family:var(--font-display);color:var(--yellow);font-size:1rem;flex-shrink:0">${c.name.charAt(0)}</div>
            <span class="cust-name-link" onclick="openCustDrawer('${encodeURIComponent(c.phone)}')" style="font-weight:600;cursor:pointer;color:var(--yellow);text-decoration:underline;text-underline-offset:3px;text-decoration-color:var(--yellow-border);transition:color 0.15s;" onmouseover="this.style.color='var(--yellow-bright)'" onmouseout="this.style.color='var(--yellow)'">${c.name}</span>
          </div>
        </td>
        <td class="text-sm">${c.phone}</td>
        <td class="text-sm">${c.motorcycle}</td>
        <td style="text-align:center;font-weight:700;color:var(--yellow)">${c.bookings}</td>
        <td class="text-sm">${fmt.dt(c.lastBooking)}</td>
      </tr>`).join('')
    : '<tr><td colspan="5" class="loading-cell">No customers found</td></tr>';
}

function openCustDrawer(encodedPhone) {
  const phone = decodeURIComponent(encodedPhone);
  const c = S.customers.find(x => x.phone === phone);
  if (!c) return;

  // Header
  document.getElementById('custDrawerAvatar').textContent = c.name.charAt(0).toUpperCase();
  document.getElementById('custDrawerName').textContent = c.name;
  document.getElementById('custDrawerMeta').textContent = c.phone;

  // Get all bookings for this customer
  const bookings = S.appointments
    .filter(a => a.customer_phone === phone)
    .sort((a, b) => new Date(b.appointment_date) - new Date(a.appointment_date));

  // Stats
  const completed = bookings.filter(a => a.status === 'completed').length;
  const pending = bookings.filter(a => a.status === 'pending').length;
  const cancelled = bookings.filter(a => a.status === 'cancelled').length;
  document.getElementById('custDrawerStats').innerHTML = `
    <div class="cust-stat"><div class="cust-stat-val">${bookings.length}</div><div class="cust-stat-label">Total</div></div>
    <div class="cust-stat"><div class="cust-stat-val" style="color:#00C97A">${completed}</div><div class="cust-stat-label">Completed</div></div>
    <div class="cust-stat"><div class="cust-stat-val" style="color:#FF9800">${pending}</div><div class="cust-stat-label">Pending</div></div>
    <div class="cust-stat"><div class="cust-stat-val" style="color:#FF4545">${cancelled}</div><div class="cust-stat-label">Cancelled</div></div>
  `;

  // Booking cards
  document.getElementById('custDrawerBookings').innerHTML = bookings.length
    ? bookings.map(a => `
      <div class="cust-booking-card">
        <div class="cust-booking-top">
          <div class="cust-booking-ref">#${a.booking_ref || a.id?.slice(0,8).toUpperCase()}</div>
          ${statusBadge(a.status)}
        </div>
        <div class="cust-booking-service">${a.service_name || '—'}</div>
        <div class="cust-booking-details">
          <span>🏍️ ${a.motorcycle_brand} ${a.motorcycle_model}</span>
          <span>📅 ${fmt.date(a.appointment_date)} ${fmt.time(a.appointment_time)}</span>
          ${a.mechanic_name ? `<span>🔧 ${a.mechanic_name}</span>` : ''}
        </div>
      </div>`).join('')
    : '<div style="color:var(--text-muted);text-align:center;padding:2rem">No bookings found.</div>';

  document.getElementById('custDrawerOverlay').classList.add('open');
  document.getElementById('custDrawer').classList.add('open');
  document.body.style.overflow = 'hidden';
}

function closeCustDrawer() {
  document.getElementById('custDrawerOverlay').classList.remove('open');
  document.getElementById('custDrawer').classList.remove('open');
  document.body.style.overflow = '';
}

function filterCustomers() {
  const q = document.getElementById('custSearch').value.toLowerCase();
  S.filteredCustomers = S.customers.filter(c =>
    !q || c.name.toLowerCase().includes(q) || (c.phone || '').toLowerCase().includes(q)
  );
  renderCustomerTable();
}

