// ════════════════════════════════════════════════════════
// SCHEDULE BLOCKS + MINI CALENDAR — Operation Management page, "Schedule Blocks" tab
// ════════════════════════════════════════════════════════

// ── SCHEDULE BLOCKS ──────────────────────────────────
// blocks/filteredBlocks live in core.js's S object definition — S must
// exist before any file can safely reference it, so per-feature files
// must not create new top-level keys on S themselves.
let calYear, calMonth;
let blockType = 'day';
let selectedBlockTime = null;

function setBlockType(type) {
  blockType = type;
  selectedBlockTime = null;
  document.getElementById('btnBlockDay').classList.toggle('active', type === 'day');
  document.getElementById('btnBlockTime').classList.toggle('active', type === 'time');
  document.getElementById('timeSlotGroup').style.display = type === 'time' ? '' : 'none';
  document.querySelectorAll('#adminTimeSlots .time-slot-btn').forEach(b => b.classList.remove('selected'));
}

document.addEventListener('DOMContentLoaded', () => {
  document.querySelectorAll('#adminTimeSlots .time-slot-btn').forEach(btn => {
    btn.addEventListener('click', () => {
      document.querySelectorAll('#adminTimeSlots .time-slot-btn').forEach(b => b.classList.remove('selected'));
      btn.classList.add('selected');
      selectedBlockTime = btn.dataset.time;
    });
  });
});

async function loadBlocks() {
  const { data, error } = await window.db.from('schedule_blocks').select('*').eq('archived', false).order('block_date', { ascending: true });
  reportLoadError('Schedule Blocks', error);
  S.blocks = data || [];
  S.filteredBlocks = [...S.blocks];
  renderBlocks();
  renderCalendar();
}

function renderBlocks() {
  const tbody = document.getElementById('blocksBody');
  const footer = document.getElementById('blocksFooter');
  if (!tbody) return;
  const data = S.filteredBlocks;
  footer.textContent = `Showing ${data.length} of ${S.blocks.length} blocks`;
  tbody.innerHTML = data.length
    ? data.map(b => `<tr>
        <td style="font-weight:600">${fmt.date(b.block_date)}</td>
        <td>${b.block_type === 'day'
          ? '<span class="badge-blocked-day">🚫 Full Day</span>'
          : '<span class="badge-blocked-time">⏰ Time Slot</span>'}</td>
        <td>${b.block_type === 'time' ? fmt.time(b.block_time) : '<span class="text-muted">—</span>'}</td>
        <td class="text-sm text-muted">${b.reason || '—'}</td>
        <td><button class="btn-icon archive" onclick="archiveBlock('${b.id}')">📦 Archive</button></td>
      </tr>`).join('')
    : '<tr><td colspan="5" class="loading-cell">No blocks set.</td></tr>';
}

function filterBlocks() {
  const q = document.getElementById('blockSearch').value.toLowerCase();
  S.filteredBlocks = S.blocks.filter(b =>
    !q || fmt.date(b.block_date).toLowerCase().includes(q) || (b.reason || '').toLowerCase().includes(q)
  );
  renderBlocks();
}

async function addBlock() {
  const date = document.getElementById('blockDate').value;
  const reason = document.getElementById('blockReason').value.trim() || null;
  if (!date) { toast('Please select a date', 'error'); return; }
  if (blockType === 'time' && !selectedBlockTime) { toast('Please select a time slot', 'error'); return; }

  // Check for duplicate
  const dup = S.blocks.find(b =>
    b.block_date === date &&
    b.block_type === blockType &&
    (blockType === 'day' || b.block_time === selectedBlockTime + ':00')
  );
  if (dup) { toast('This date/time is already blocked', 'warning'); return; }

  const payload = {
    block_date: date,
    block_type: blockType,
    block_time: blockType === 'time' ? selectedBlockTime + ':00' : null,
    reason,
  };

  const { data, error } = await window.db.from('schedule_blocks').insert([payload]).select().single();
  if (error) { toast('Failed to add block: ' + error.message, 'error'); return; }
  S.blocks.push(data);
  S.filteredBlocks = [...S.blocks];
  renderBlocks();
  renderCalendar();
  // Reset form
  document.getElementById('blockDate').value = '';
  document.getElementById('blockReason').value = '';
  selectedBlockTime = null;
  document.querySelectorAll('#adminTimeSlots .time-slot-btn').forEach(b => b.classList.remove('selected'));
  toast('Block added! Customers cannot book this slot.');
}

async function archiveBlock(id) {
  if (!confirm('Archive this block? Customers will be able to book this slot again. You can restore it anytime from Archive Inventory.')) return;
  const { error } = await window.db.from('schedule_blocks').update({ archived: true }).eq('id', id);
  if (error) { toast('Failed to archive block', 'error'); return; }
  S.blocks = S.blocks.filter(b => b.id !== id);
  S.filteredBlocks = S.filteredBlocks.filter(b => b.id !== id);
  renderBlocks();
  renderCalendar();
  refreshArchiveCount();
  toast('Block archived!');
}

// ── MINI CALENDAR ──────────────────────────────────────
function initCalendar() {
  const now = new Date();
  calYear = now.getFullYear();
  calMonth = now.getMonth();
  renderCalendar();
}

function prevCalMonth() { calMonth--; if (calMonth < 0) { calMonth = 11; calYear--; } renderCalendar(); }
function nextCalMonth() { calMonth++; if (calMonth > 11) { calMonth = 0; calYear++; } renderCalendar(); }

function renderCalendar() {
  const label = document.getElementById('calMonthLabel');
  const grid = document.getElementById('calGrid');
  if (!label || !grid) return;
  const months = ['January','February','March','April','May','June','July','August','September','October','November','December'];
  label.textContent = `${months[calMonth]} ${calYear}`;

  const today = new Date();
  const todayStr = today.toISOString().split('T')[0];

  // Build sets of blocked dates
  const blockedDaySet = new Set(S.blocks.filter(b => b.block_type === 'day').map(b => b.block_date));
  const timeBlockSet = new Set(S.blocks.filter(b => b.block_type === 'time').map(b => b.block_date));

  const firstDay = new Date(calYear, calMonth, 1).getDay();
  const daysInMonth = new Date(calYear, calMonth + 1, 0).getDate();
  const daysInPrev = new Date(calYear, calMonth, 0).getDate();

  let cells = '';
  // Prev month padding
  for (let i = firstDay - 1; i >= 0; i--) {
    cells += `<div class="cal-cell other-month">${daysInPrev - i}</div>`;
  }
  // This month
  for (let d = 1; d <= daysInMonth; d++) {
    const dateStr = `${calYear}-${String(calMonth+1).padStart(2,'0')}-${String(d).padStart(2,'0')}`;
    const isPast = dateStr < todayStr;
    const isToday = dateStr === todayStr;
    const isBlockedDay = blockedDaySet.has(dateStr);
    const hasTimeBlocks = timeBlockSet.has(dateStr);
    let cls = 'cal-cell';
    if (isPast) cls += ' past';
    if (isToday) cls += ' today';
    if (isBlockedDay) cls += ' blocked-day';
    if (hasTimeBlocks) cls += ' has-time-blocks';
    const dot = (isBlockedDay || hasTimeBlocks) ? '<span class="cal-dot"></span>' : '';
    cells += `<div class="${cls}" title="${isBlockedDay ? 'Full day blocked' : hasTimeBlocks ? 'Some times blocked' : ''}">${d}${dot}</div>`;
  }
  // Next month padding
  const totalCells = firstDay + daysInMonth;
  const remaining = totalCells % 7 === 0 ? 0 : 7 - (totalCells % 7);
  for (let i = 1; i <= remaining; i++) {
    cells += `<div class="cal-cell other-month">${i}</div>`;
  }
  grid.innerHTML = cells;
}
