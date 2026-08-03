// ════════════════════════════════════════════════════════
// NOTIFICATIONS — the 🔔 bell: new-appointment alerts via Supabase Realtime
// ════════════════════════════════════════════════════════

// ── NOTIFICATIONS ─────────────────────────────────────
const NOTIF_KEY = 'rider_admin_notifs';
let notifications = [];

function loadStoredNotifs() {
  try { notifications = JSON.parse(localStorage.getItem(NOTIF_KEY)) || []; }
  catch { notifications = []; }
}

function saveNotifs() {
  localStorage.setItem(NOTIF_KEY, JSON.stringify(notifications.slice(0, 50)));
}

function getTimeAgo(isoString) {
  const diff = Date.now() - new Date(isoString).getTime();
  const mins = Math.floor(diff / 60000);
  if (mins < 1) return 'Just now';
  if (mins < 60) return `${mins}m ago`;
  const hrs = Math.floor(mins / 60);
  if (hrs < 24) return `${hrs}h ago`;
  return `${Math.floor(hrs / 24)}d ago`;
}

function renderNotifPanel() {
  const list = document.getElementById('notifList');
  const empty = document.getElementById('notifEmpty');
  const countEl = document.getElementById('notifCount');
  const bell = document.getElementById('notifBell');

  const unread = notifications.filter(n => !n.read).length;

  if (unread > 0) {
    countEl.textContent = unread > 99 ? '99+' : unread;
    countEl.classList.remove('hidden');
  } else {
    countEl.classList.add('hidden');
  }

  bell.classList.toggle('has-new', unread > 0);

  if (notifications.length === 0) {
    empty.style.display = 'flex';
    list.querySelectorAll('.notif-item').forEach(el => el.remove());
    return;
  }
  empty.style.display = 'none';

  list.querySelectorAll('.notif-item').forEach(el => el.remove());
  notifications.forEach(n => {
    const item = document.createElement('div');
    item.className = `notif-item${n.read ? '' : ' unread'}`;
    item.dataset.id = n.id;
    item.innerHTML = `
      <div class="notif-icon">🔔</div>
      <div class="notif-body">
        <div class="notif-title">${n.title}</div>
        <div class="notif-desc">${n.desc}</div>
        <div class="notif-time">${getTimeAgo(n.time)}</div>
        <span class="notif-view-btn">View Appointment →</span>
      </div>`;
    item.addEventListener('click', () => {
      markNotifRead(n.id);
      toggleNotifPanel(false);
      switchPage('appointments');
      setTimeout(() => viewApptDetails(n.apptId), 120);
    });
    list.appendChild(item);
  });
}

function addNotification(appt) {
  const n = {
    id: `notif_${Date.now()}_${Math.random().toString(36).slice(2)}`,
    apptId: appt.id,
    title: `New Booking — ${appt.customer_name || 'Customer'}`,
    desc: `${appt.service_name || 'Service'} on ${fmt.date(appt.appointment_date)} at ${fmt.time(appt.appointment_time)}`,
    time: new Date().toISOString(),
    read: false,
  };
  notifications.unshift(n);
  saveNotifs();
  renderNotifPanel();

  const bell = document.getElementById('notifBell');
  bell.classList.remove('has-new');
  void bell.offsetWidth;
  bell.classList.add('has-new');

  toast(`New booking from ${appt.customer_name || 'a customer'}!`, 'success');
}

function markNotifRead(id) {
  const n = notifications.find(x => x.id === id);
  if (n) { n.read = true; saveNotifs(); renderNotifPanel(); }
}

// Called whenever an appointment's status changes away from 'pending' —
// from this admin's own status dropdown, another admin's session, or a
// customer cancelling their own booking on the public site. A pending-only
// notification stops being useful the moment it's no longer pending, so it
// gets dropped rather than lingering as stale/outdated info.
function removeNotifForAppt(apptId) {
  const before = notifications.length;
  notifications = notifications.filter(n => n.apptId !== apptId);
  if (notifications.length !== before) {
    saveNotifs();
    renderNotifPanel();
  }
}

function clearAllNotifs() {
  notifications = [];
  saveNotifs();
  renderNotifPanel();
}

function toggleNotifPanel(forceState) {
  const panel = document.getElementById('notifPanel');
  const isHidden = panel.classList.contains('hidden');
  const shouldOpen = forceState !== undefined ? forceState : isHidden;
  if (shouldOpen) {
    panel.classList.remove('hidden');
    setTimeout(() => {
      notifications.forEach(n => n.read = true);
      saveNotifs();
      renderNotifPanel();
    }, 1500);
  } else {
    panel.classList.add('hidden');
  }
}

document.addEventListener('click', e => {
  const wrap = document.getElementById('notifWrap');
  if (wrap && !wrap.contains(e.target)) {
    document.getElementById('notifPanel').classList.add('hidden');
  }
});

function initNotifications() {
  loadStoredNotifs();
  renderNotifPanel();

  window.db
    .channel('admin-new-bookings')
    .on(
      'postgres_changes',
      { event: 'INSERT', schema: 'public', table: 'appointments' },
      payload => {
        const appt = payload.new;
        S.appointments.unshift(appt);
        S.filteredAppts = [...S.appointments];
        const pending = S.appointments.filter(a => a.status === 'pending').length;
        const badge = document.getElementById('pendingBadge');
        if (pending > 0) { badge.textContent = pending; badge.classList.add('show'); }
        if (document.getElementById('page-dashboard').classList.contains('active')) buildDashboard();
        if (document.getElementById('page-appointments').classList.contains('active')) renderAppointments();
        addNotification(appt);
      }
    )
    .on(
      'postgres_changes',
      { event: 'UPDATE', schema: 'public', table: 'appointments' },
      payload => {
        const appt = payload.new;
        // Keep local state in sync regardless of where the change came from
        // (this admin's own click already does this locally, so this mainly
        // covers another admin's session or a customer cancelling on the site).
        const idx = S.appointments.findIndex(a => a.id === appt.id);
        if (idx !== -1) S.appointments[idx] = appt;
        S.filteredAppts = S.filteredAppts.map(a => a.id === appt.id ? appt : a);
        const pending = S.appointments.filter(a => a.status === 'pending').length;
        const badge = document.getElementById('pendingBadge');
        badge.textContent = pending; badge.classList.toggle('show', pending > 0);
        if (document.getElementById('page-dashboard').classList.contains('active')) buildDashboard();
        if (document.getElementById('page-appointments').classList.contains('active')) renderAppointments();

        if (appt.status !== 'pending') removeNotifForAppt(appt.id);
      }
    )
    .subscribe();
}

