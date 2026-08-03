// scripts/generate-env.js
//
// This site is a static, no-bundler project — the browser can never see
// process.env directly, so Vercel's "Environment Variables" dashboard has
// no effect on client-side code by default.
//
// This script runs during Vercel's build step (see package.json "build" and
// vercel.json "buildCommand") and writes js/env.js — a tiny generated file
// that puts the real values on `window` BEFORE js/config.js runs.

const fs = require('fs');
const path = require('path');

const url = process.env.SUPABASE_URL || '';
const key = process.env.SUPABASE_ANON_KEY || '';

const output = `// AUTO-GENERATED at build time by scripts/generate-env.js — do not edit by hand.
// Source: environment variables SUPABASE_URL / SUPABASE_ANON_KEY
// (set these in Vercel → Project Settings → Environment Variables)
window.ENV_SUPABASE_URL = ${JSON.stringify(url)};
window.ENV_SUPABASE_ANON_KEY = ${JSON.stringify(key)};
`;

const outPath = path.join(__dirname, '..', 'js', 'env.js');
fs.writeFileSync(outPath, output);

if (url && key) {
  console.log('[build] js/env.js generated from SUPABASE_URL / SUPABASE_ANON_KEY env vars.');
} else {
  console.warn('[build] SUPABASE_URL / SUPABASE_ANON_KEY not set in this environment.');
  console.warn('[build] js/config.js will fall back to its built-in default project.');
}
