// ════════════════════════════════════════════════════════
// INIT — kicks off the initial data loads once the page is ready. Load this file LAST.
// ════════════════════════════════════════════════════════

// ── INIT ───────────────────────────────────────────────
(async function init() {
  await Promise.all([
    loadServices(),
    loadProducts(),
    loadScheduleBlocks(),
  ]);

  // Observe all existing reveal elements
  document.querySelectorAll('.reveal').forEach(el => revealObserver.observe(el));
})();