/* Trading Journal — Benjamin
   Vanilla JS + Supabase. Geen build-stap nodig. */
'use strict';

const SUPABASE_URL = 'https://qenyhsqommhcfcevxepr.supabase.co';
const SUPABASE_KEY = 'sb_publishable_t_Z9eDJa4Qaljd36OPpknw_NgfS3FTh';
const BUCKET = 'screenshots';

const sb = window.supabase.createClient(SUPABASE_URL, SUPABASE_KEY, {
  auth: { persistSession: true, autoRefreshToken: true, detectSessionInUrl: false }
});

/* ---------------- helpers ---------------- */
const $app = document.getElementById('app');
const esc = (s) => String(s == null ? '' : s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const ls = {
  get(k, d) { try { const v = localStorage.getItem('tj.' + k); return v == null ? d : JSON.parse(v); } catch (e) { return d; } },
  set(k, v) { try { localStorage.setItem('tj.' + k, JSON.stringify(v)); } catch (e) { /* ignore */ } }
};
const parseNum = (v) => {
  if (v == null) return null;
  const s = String(v).trim().replace(/\s/g, '').replace(',', '.').replace('−', '-');
  if (s === '' || s === '-' || s === '+') return null;
  const n = Number(s);
  return Number.isFinite(n) ? n : null;
};
const numStr = (n) => (n == null ? '' : String(Math.abs(n)).replace('.', ','));
const nf = new Intl.NumberFormat('nl-NL', { maximumFractionDigits: 2 });
const nf0 = new Intl.NumberFormat('nl-NL', { maximumFractionDigits: 0 });
const sign = (v) => (v > 0 ? '+' : v < 0 ? '−' : '');
const fmtR = (r) => (r == null ? '–' : sign(r) + Math.abs(r).toFixed(1).replace('.', ',') + 'R');
const fmtR2 = (r) => (r == null ? '–' : sign(r) + Math.abs(r).toFixed(2).replace('.', ',') + 'R');
const fmtMoney = (m) => (m == null ? '–' : sign(m) + '$' + nf.format(Math.abs(m)));
const fmtBal = (m) => (m == null ? '–' : '$' + nf0.format(m));
const cls = (v) => (v == null ? 'be' : v > 0 ? 'win' : v < 0 ? 'loss' : 'be');
const resultOf = (t) => (t.result_r != null ? Number(t.result_r) : t.result_money != null ? Number(t.result_money) : null);
const pct = (a, b) => (b ? Math.round((a / b) * 100) : 0);
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
const cap = (s) => s.charAt(0).toUpperCase() + s.slice(1);

const dfDay = new Intl.DateTimeFormat('nl-NL', { weekday: 'short', day: 'numeric', month: 'short' });
const dfDayY = new Intl.DateTimeFormat('nl-NL', { weekday: 'short', day: 'numeric', month: 'short', year: 'numeric' });
const dfTime = new Intl.DateTimeFormat('nl-NL', { hour: '2-digit', minute: '2-digit' });
const dfFull = new Intl.DateTimeFormat('nl-NL', { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric', hour: '2-digit', minute: '2-digit' });
const clean = (s) => s.replace(/\./g, '');
const dayKey = (d) => d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0');
function dayLabel(d) {
  const now = new Date();
  const k = dayKey(d);
  const y = new Date(now); y.setDate(now.getDate() - 1);
  const base = clean(d.getFullYear() === now.getFullYear() ? dfDay.format(d) : dfDayY.format(d));
  if (k === dayKey(now)) return 'Vandaag · ' + base;
  if (k === dayKey(y)) return 'Gisteren · ' + base;
  return cap(base);
}
const toLocalInput = (d) => {
  const p = (n) => String(n).padStart(2, '0');
  return d.getFullYear() + '-' + p(d.getMonth() + 1) + '-' + p(d.getDate()) + 'T' + p(d.getHours()) + ':' + p(d.getMinutes());
};
function sessionFor(d) {
  const h = d.getHours() + d.getMinutes() / 60;
  if (h >= 1 && h < 9) return 'Azië';
  if (h >= 9 && h < 14.5) return 'Londen';
  if (h >= 14.5 && h < 22) return 'New York';
  return 'Buiten sessie';
}
function startOfWeek(d) { const x = new Date(d); const day = (x.getDay() + 6) % 7; x.setHours(0, 0, 0, 0); x.setDate(x.getDate() - day); return x; }
function startOfMonth(d) { return new Date(d.getFullYear(), d.getMonth(), 1); }

/* ---------------- icons ---------------- */
const I = {
  trades: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round"><rect x="4" y="4" width="16" height="6" rx="2"/><rect x="4" y="14" width="16" height="6" rx="2"/></svg>',
  stats: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round"><path d="M4 20V10M10 20V4M16 20v-7M22 20H2"/></svg>',
  accounts: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M12 3l8 4v5c0 4.5-3.4 8.3-8 9-4.6-.7-8-4.5-8-9V7z"/><path d="M9 12l2 2 4-4"/></svg>',
  more: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round"><circle cx="5" cy="12" r="1.5"/><circle cx="12" cy="12" r="1.5"/><circle cx="19" cy="12" r="1.5"/></svg>',
  plus: '<svg width="26" height="26" viewBox="0 0 24 24" fill="none" stroke="#09090B" stroke-width="2.4" stroke-linecap="round"><path d="M12 5v14M5 12h14"/></svg>',
  close: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round"><path d="M6 6l12 12M18 6L6 18"/></svg>',
  back: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M15 6l-6 6 6 6"/></svg>',
  up: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M7 17L17 7M9 7h8v8"/></svg>',
  down: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M7 7l10 10M17 9v8H9"/></svg>',
  camera: '<svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M4 8h3l2-3h6l2 3h3v11H4z"/><circle cx="12" cy="13" r="3.5"/></svg>',
  cam: '<svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M4 8h3l2-3h6l2 3h3v11H4z"/><circle cx="12" cy="13" r="3.5"/></svg>',
  chev: '<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="#A1A1AA" stroke-width="2" stroke-linecap="round"><path d="M6 9l6 6 6-6"/></svg>',
  chevUp: '<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="#A1A1AA" stroke-width="2" stroke-linecap="round"><path d="M6 15l6-6 6 6"/></svg>',
  warn: '<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" style="flex-shrink:0;margin-top:1px"><path d="M12 3l9.5 17h-19z"/><path d="M12 10v4M12 17.5v.01"/></svg>',
  mark: '<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="#09090B" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"><path d="M3 17l6-6 4 4 8-8"/></svg>'
};

/* ---------------- asset logos ---------------- */
const FLAGS = {
  USD: '<svg viewBox="0 0 13 13" preserveAspectRatio="xMinYMid slice"><rect width="13" height="13" fill="#fff"/><g fill="#B22234"><rect y="0" width="13" height="1"/><rect y="2" width="13" height="1"/><rect y="4" width="13" height="1"/><rect y="6" width="13" height="1"/><rect y="8" width="13" height="1"/><rect y="10" width="13" height="1"/><rect y="12" width="13" height="1"/></g><rect width="6.5" height="7" fill="#3C3B6E"/></svg>',
  EUR: '<svg viewBox="0 0 36 36"><rect width="36" height="36" fill="#003399"/><g fill="#FFCC00"><circle cx="28" cy="18" r="1.8"/><circle cx="26.66" cy="23" r="1.8"/><circle cx="23" cy="26.66" r="1.8"/><circle cx="18" cy="28" r="1.8"/><circle cx="13" cy="26.66" r="1.8"/><circle cx="9.34" cy="23" r="1.8"/><circle cx="8" cy="18" r="1.8"/><circle cx="9.34" cy="13" r="1.8"/><circle cx="13" cy="9.34" r="1.8"/><circle cx="18" cy="8" r="1.8"/><circle cx="23" cy="9.34" r="1.8"/><circle cx="26.66" cy="13" r="1.8"/></g></svg>',
  GBP: '<svg viewBox="15 0 30 30" preserveAspectRatio="xMidYMid slice"><rect width="60" height="30" fill="#012169"/><path d="M0,0 L60,30 M60,0 L0,30" stroke="#fff" stroke-width="6"/><path d="M0,0 L60,30 M60,0 L0,30" stroke="#C8102E" stroke-width="2"/><path d="M30,0 V30 M0,15 H60" stroke="#fff" stroke-width="10"/><path d="M30,0 V30 M0,15 H60" stroke="#C8102E" stroke-width="6"/></svg>',
  JPY: '<svg viewBox="0 0 36 36"><rect width="36" height="36" fill="#fff"/><circle cx="18" cy="18" r="9" fill="#BC002D"/></svg>',
  CHF: '<svg viewBox="0 0 36 36"><rect width="36" height="36" fill="#DA291C"/><path d="M15 8h6v7h7v6h-7v7h-6v-7H8v-6h7z" fill="#fff"/></svg>',
  CAD: '<svg viewBox="0 0 36 36"><rect width="36" height="36" fill="#fff"/><rect width="9" height="36" fill="#D52B1E"/><rect x="27" width="9" height="36" fill="#D52B1E"/><path d="M18 9l2 4 3-1-1 6 3-1-1 3 2 1-6 3v3h-2v-3l-6-3 2-1-1-3 3 1-1-6 3 1z" fill="#D52B1E"/></svg>',
  AUD: '<svg viewBox="0 0 36 36"><rect width="36" height="36" fill="#012169"/><path d="M0,0 L18,9 M18,0 L0,9" stroke="#fff" stroke-width="2.4"/><path d="M9,0 V9 M0,4.5 H18" stroke="#fff" stroke-width="3.6"/><path d="M9,0 V9 M0,4.5 H18" stroke="#C8102E" stroke-width="2"/><g fill="#fff"><circle cx="10" cy="26" r="3"/><circle cx="27" cy="12" r="1.6"/><circle cx="24" cy="20" r="1.6"/><circle cx="30" cy="22" r="1.6"/><circle cx="27" cy="30" r="1.8"/></g></svg>',
  NZD: '<svg viewBox="0 0 36 36"><rect width="36" height="36" fill="#012169"/><path d="M0,0 L18,9 M18,0 L0,9" stroke="#fff" stroke-width="2.4"/><path d="M9,0 V9 M0,4.5 H18" stroke="#fff" stroke-width="3.6"/><path d="M9,0 V9 M0,4.5 H18" stroke="#C8102E" stroke-width="2"/><g fill="#CC142B" stroke="#fff" stroke-width="0.8"><circle cx="26" cy="11" r="1.8"/><circle cx="22" cy="19" r="1.8"/><circle cx="30" cy="18" r="1.8"/><circle cx="26" cy="29" r="2"/></g></svg>'
};
const METALS = { XAU: { t: 'Au', c: '' }, XAG: { t: 'Ag', c: 'silver' } };
function baseBadge(code, fs) {
  if (METALS[code]) return '<div class="coin ' + METALS[code].c + '" style="font-size:' + fs + 'px">' + METALS[code].t + '</div>';
  if (FLAGS[code]) return FLAGS[code];
  return '<div class="letters" style="font-size:' + Math.round(fs * 0.8) + 'px">' + esc(code.slice(0, 3)) + '</div>';
}
function splitPair(p) {
  const s = String(p || '').toUpperCase().replace(/[^A-Z0-9]/g, '');
  if (s.length === 6 && /^[A-Z]{6}$/.test(s)) return [s.slice(0, 3), s.slice(3)];
  return [s, null];
}
function assetLogo(pair) {
  const [b, q] = splitPair(pair);
  return '<div class="logo" role="img" aria-label="' + esc(pair) + '"><div class="base">' + baseBadge(b, 14) + '</div>' +
    (q ? '<div class="quote">' + baseBadge(q, 8) + '</div>' : '') + '</div>';
}
function miniLogo(pair) {
  const [b] = splitPair(pair);
  return '<span class="mini-logo" aria-hidden="true">' + baseBadge(b, 9) + '</span>';
}

/* ---------------- state ---------------- */
const DEFAULT_PAIRS = ['XAUUSD', 'EURUSD', 'GBPUSD'];
const SETUPS = ['Liquidity sweep', 'Balance shift'];
const MISTAKES = ['Entry zonder balance shift', 'Niet gewacht op retrace/candle close', 'SL niet op protected', 'TP niet op liquiditeit', 'SL verplaatst', 'TP niet laten lopen', 'In trade blijven kijken', 'Tijdens nieuws', 'FOMO', 'Revenge trade'];
const EMOTIONS = ['Rustig', 'Zelfverzekerd', 'Ongeduldig', 'Twijfel', 'Angstig', 'Gefrustreerd', 'Hebzuchtig'];
const TIMEFRAMES = ['M1', 'M5', 'M15', 'H1', 'H4'];
const SESSIONS = ['Azië', 'Londen', 'New York', 'Buiten sessie'];

const S = {
  session: null, ready: false, loading: false, loaded: false,
  mode: ls.get('mode', 'live'),
  acc: ls.get('acc', { live: 'all', backtest: 'all' }),
  view: 'trades', pair: 'all', period: ls.get('period', 'all'),
  accounts: [], trades: [],
  form: null, detail: null, accForm: null, lightbox: null,
  toast: null, busy: false, loginErr: null,
  statsTab: ls.get('statsTab', 'week'), weekOffset: 0,
  reviews: [], reviewsMissing: false, rv: null
};
const urlCache = {};
let toastTimer = null;
function toast(msg) { S.toast = msg; render(); clearTimeout(toastTimer); toastTimer = setTimeout(() => { S.toast = null; render(); }, 2600); }
function savePrefs() { ls.set('mode', S.mode); ls.set('acc', S.acc); ls.set('period', S.period); }

const accountsOf = (mode) => S.accounts.filter((a) => a.mode === mode && !a.archived);
const accById = (id) => S.accounts.find((a) => a.id === id);
function currentAccId() {
  const v = S.acc[S.mode];
  if (v !== 'all' && !accById(v)) return 'all';
  return v;
}
function filteredTrades(opts) {
  const o = opts || {};
  const accId = currentAccId();
  let list = S.trades.filter((t) => t.mode === S.mode);
  if (accId !== 'all') list = list.filter((t) => t.account_id === accId);
  if (!o.ignorePair && S.pair !== 'all') list = list.filter((t) => t.pair === S.pair);
  if (S.period !== 'all') {
    const from = S.period === 'week' ? startOfWeek(new Date()) : startOfMonth(new Date());
    list = list.filter((t) => new Date(t.opened_at) >= from);
  }
  return list;
}
function knownPairs() {
  const set = new Set(DEFAULT_PAIRS);
  S.trades.forEach((t) => set.add(t.pair));
  return Array.from(set);
}
const RETIRED_TAGS = ['FVG', 'Order block', 'BOS', 'CHoCH', 'Breaker', 'Killzone', 'Te vroeg ingestapt', 'Te laat ingestapt', 'Te vroeg gesloten', 'Te groot risico', 'Tegen plan in'];
function knownTags(field, base) {
  const set = new Set(base);
  S.trades.forEach((t) => (t[field] || []).forEach((x) => { if (RETIRED_TAGS.indexOf(x) < 0) set.add(x); }));
  return Array.from(set);
}

/* ---------------- data ---------------- */
async function loadAll() {
  S.loading = true; render();
  const [a, t] = await Promise.all([
    sb.from('accounts').select('*').order('created_at', { ascending: true }),
    sb.from('trades').select('*').order('opened_at', { ascending: false })
  ]);
  S.loading = false;
  if (a.error || t.error) {
    const e = a.error || t.error;
    console.error(e);
    toast(/relation|does not exist|schema cache/i.test(e.message) ? 'Database nog niet ingesteld: draai eerst de SQL in Supabase.' : 'Laden mislukt: ' + e.message);
    return;
  }
  S.accounts = a.data || [];
  S.trades = t.data || [];
  S.loaded = true;
  render();
  const r = await sb.from('weekly_reviews').select('*');
  if (r.error) { S.reviewsMissing = true; console.warn(r.error.message); }
  else { S.reviewsMissing = false; S.reviews = r.data || []; }
  render();
}
async function ensureUrls(paths) {
  const need = paths.filter((p) => !urlCache[p] || urlCache[p].exp < Date.now() + 60000);
  if (!need.length) return;
  const { data, error } = await sb.storage.from(BUCKET).createSignedUrls(need, 3600);
  if (error) { console.error(error); return; }
  (data || []).forEach((d) => { if (d.signedUrl) urlCache[d.path] = { url: d.signedUrl, exp: Date.now() + 3600 * 1000 }; });
  render();
}
const urlOf = (p) => (urlCache[p] ? urlCache[p].url : '');

function loadImage(file) {
  return new Promise((res, rej) => {
    const url = URL.createObjectURL(file);
    const img = new Image();
    img.onload = () => { res(img); setTimeout(() => URL.revokeObjectURL(url), 1000); };
    img.onerror = rej;
    img.src = url;
  });
}
async function compress(file) {
  try {
    const img = await loadImage(file);
    const max = 1800;
    const scale = Math.min(1, max / Math.max(img.naturalWidth, img.naturalHeight));
    const w = Math.round(img.naturalWidth * scale), h = Math.round(img.naturalHeight * scale);
    const c = document.createElement('canvas'); c.width = w; c.height = h;
    c.getContext('2d').drawImage(img, 0, 0, w, h);
    const blob = await new Promise((r) => c.toBlob(r, 'image/jpeg', 0.82));
    return blob || file;
  } catch (e) { return file; }
}


/* ---------------- tradingplan ---------------- */
const TFS = [['M', 'M'], ['W', 'W'], ['D', 'D'], ['H4', '4H'], ['H1', '1H']];
const TF_LABEL = { M: 'Monthly', W: 'Weekly', D: 'Daily', H4: '4H', H1: '1H' };
const COMBOS = [['M', 'W', 'D'], ['M', 'D', 'H4'], ['M', 'D', 'H1'], ['W', 'D', 'H4'], ['W', 'D', 'H1'], ['D', 'H4', 'H1']];
const comboLabel = (c) => c.map((k) => (k === 'H4' ? '4H' : k === 'H1' ? '1H' : k)).join('+') + (c[0] === 'D' ? ' (scalp)' : '');
const BS_TFS = ['1m', '5m', '15m', '1H'];
const RISKS = [0.5, 1, 2];
const planOf = (t) => (t && t.plan && typeof t.plan === 'object' ? t.plan : {});
function tfBias(x) {
  if (!x || !x.liq || !x.bal) return null;
  return x.liq === x.bal && x.liq !== '50' ? x.liq : '50';
}
/* Uitkomst van de analyse: { state: 'aplus'|'combo'|'against'|'none'|'incomplete', label, dir } */
function biasResult(plan, direction) {
  const b = plan.bias || {};
  const vals = {};
  let filled = 0;
  TFS.forEach(([k]) => { vals[k] = tfBias(b[k]); if (vals[k]) filled++; });
  if (!filled) return { state: 'empty', label: 'Analyse niet ingevuld' };
  const dir = direction === 'short' ? 'bear' : 'bull';
  const opp = dir === 'bull' ? 'bear' : 'bull';
  const all = (d) => TFS.every(([k]) => vals[k] === d);
  if (all(dir)) return { state: 'aplus', label: 'A+', dir };
  const hit = COMBOS.find((c) => c.every((k) => vals[k] === dir));
  if (hit) return { state: 'combo', label: comboLabel(hit), dir };
  if (all(opp) || COMBOS.some((c) => c.every((k) => vals[k] === opp))) return { state: 'against', label: 'Bias is ' + (opp === 'bull' ? 'bullish' : 'bearish') + ', trade tegen bias', dir: opp };
  if (filled < 5) return { state: 'incomplete', label: 'Nog geen geldige combinatie', dir: null };
  return { state: 'none', label: 'Geen geldige combinatie', dir: null };
}
const biasValid = (r) => r.state === 'aplus' || r.state === 'combo';
function poiInLine(t) { const p = planOf(t); if (!p.poi_dir) return null; return p.poi_dir === (t.direction === 'short' ? 'bear' : 'bull'); }
function poiStrong(t) { const p = planOf(t); return (p.poi_tf === 'D' || p.poi_tf === 'H4') && poiInLine(t) === true && biasValid(biasResult(p, t.direction)); }
function plannedRR(entry, sl, tp) {
  const e = parseNum(entry), s = parseNum(sl), t = parseNum(tp);
  if (e == null || s == null || t == null || e === s) return null;
  return Math.abs(t - e) / Math.abs(e - s);
}
function accKind(t) { const a = accById(t.account_id); return a && a.kind ? a.kind : null; }
function sameDayTrades(t) {
  const k = dayKey(new Date(t.opened_at));
  return S.trades.filter((x) => x.mode === t.mode && (x.account_id || '') === (t.account_id || '') && dayKey(new Date(x.opened_at)) === k)
    .sort((a, b) => new Date(a.opened_at) - new Date(b.opened_at) || String(a.id).localeCompare(String(b.id)));
}
function dayContext(t) {
  const list = sameDayTrades(t);
  let idx = list.findIndex((x) => x.id === t.id);
  if (idx < 0) { idx = list.filter((x) => new Date(x.opened_at) <= new Date(t.opened_at)).length; list.splice(idx, 0, t); }
  const before = list.slice(0, idx);
  const prevLoss = before.some((x) => (resultOf(x) || 0) < 0);
  return { index: idx, prevLoss };
}
/* Automatische plan-overtredingen (worden niet opgeslagen, altijd actueel berekend) */
function autoViolations(t) {
  const p = planOf(t);
  const out = [];
  const br = biasResult(p, t.direction);
  if (br.state === 'none' || br.state === 'against') out.push('Geen geldige biascombinatie');
  if (poiInLine(t) === false) out.push('POI tegen bias in');
  const risk = p.risk_pct != null ? Number(p.risk_pct) : null;
  const ctx = dayContext(t);
  if (risk != null) {
    const max = accKind(t) === 'challenge' ? 2 : 1;
    if (risk > max) out.push('Te groot risico');
  }
  if (ctx.index >= 2) out.push('3e trade op een dag');
  if (ctx.prevLoss) {
    if (br.state !== 'aplus') out.push('Na verlies geen A+');
    if (risk != null && risk > 0.5) out.push('Na verlies niet op 0,5% risico');
  }
  return out;
}
const allViolations = (t) => autoViolations(t).concat(t.mistakes || []);
/* Automatische setup-tags uit de plan-check */
function planTags(t) {
  const p = planOf(t);
  const out = [];
  const br = biasResult(p, t.direction);
  if (biasValid(br)) out.push(br.label);
  if (p.poi_tf) out.push(TF_LABEL[p.poi_tf] + ' POI');
  if (poiStrong(t)) out.push('Sterke POI');
  if (p.bs_tf) out.push(p.bs_tf + ' BS');
  if (p.entry_type === 'direct') out.push('Direct op BS');
  if (p.entry_type === 'retrace') out.push('Retrace + candle close');
  if (p.mgmt === 'be') out.push('BE');
  if (p.mgmt === 'partial') out.push('Partials');
  if (p.mgmt === 'run') out.push('Laten lopen');
  if (Number(p.risk_pct) === 0.5) out.push('0,5% risk');
  return out;
}
/* Plan-score: alleen regels die je hebt ingevuld tellen mee */
function planChecks(t) {
  const p = planOf(t);
  const checks = [];
  const br = biasResult(p, t.direction);
  const v = autoViolations(t);
  const m = t.mistakes || [];
  if (br.state !== 'empty' && br.state !== 'incomplete') checks.push(['Geldige bias (A+ of combinatie)', biasValid(br)]);
  if (p.poi_dir) checks.push(['POI in lijn met bias', poiInLine(t) === true]);
  if (p.bs_tf || m.indexOf('Entry zonder balance shift') >= 0) checks.push(['Entry op balance shift', !!p.bs_tf && m.indexOf('Entry zonder balance shift') < 0]);
  if (p.sl_protected != null) checks.push(['SL op protected', p.sl_protected === true]);
  if (p.tp_liquidity != null) checks.push(['TP op liquiditeit', p.tp_liquidity === true]);
  if (p.risk_pct != null) checks.push(['Risico binnen regel', v.indexOf('Te groot risico') < 0]);
  checks.push(['Max 2 trades per dag', v.indexOf('3e trade op een dag') < 0]);
  if (dayContext(t).prevLoss) checks.push(['Na verlies: A+ op 0,5%', v.indexOf('Na verlies geen A+') < 0 && v.indexOf('Na verlies niet op 0,5% risico') < 0]);
  if (p.sl_moved != null) checks.push(['SL niet verplaatst', p.sl_moved === false && m.indexOf('SL verplaatst') < 0]);
  if (t.mode === 'live' && p.phone_closed != null) checks.push(['Telefoon dicht tijdens trade', p.phone_closed === true]);
  const passed = checks.filter((c) => c[1]).length;
  return { checks, passed, total: checks.length, clean: allViolations(t).length === 0 };
}
/* Vorige analyse van hetzelfde pair overnemen (live: zelfde dag; backtest: laatste) */
function previousAnalysis(mode, pair, when) {
  const k = dayKey(when);
  const cand = S.trades.filter((x) => x.mode === mode && x.pair === pair && planOf(x).bias && Object.keys(planOf(x).bias).length)
    .filter((x) => mode === 'backtest' || dayKey(new Date(x.opened_at)) === k)
    .sort((a, b) => new Date(b.opened_at) - new Date(a.opened_at));
  return cand[0] || null;
}

/* ---------------- trade form ---------------- */
function lastTrade() { return S.trades.find((t) => t.mode === S.mode) || S.trades[0]; }
function openNew() {
  const now = new Date();
  const lt = lastTrade();
  const accId = currentAccId();
  const accs = accountsOf(S.mode);
  S.form = {
    id: null, mode: S.mode,
    account_id: accId !== 'all' ? accId : (accs[0] ? accs[0].id : ''),
    pair: lt ? lt.pair : 'XAUUSD', direction: 'long',
    opened_at: toLocalInput(now), session: sessionFor(now), sessionManual: false,
    timeframe: '',
    outcome: null, r: '', money: '',
    entry: '', sl: '', tp: '', exit: '',
    setups: [], emotion: '', mistakes: [], notes: '',
    shots: [], newFiles: [], removed: [], more: false,
    plan: { bias: {}, risk_pct: lastRisk() }, biasFrom: null
  };
  applyPrevAnalysis();
  S.detail = null;
  render();
}
function lastRisk() { const lt = S.trades.find((t) => t.mode === S.mode && planOf(t).risk_pct != null); return lt ? Number(planOf(lt).risk_pct) : 1; }
function applyPrevAnalysis() {
  const f = S.form;
  if (!f || f.id) return;
  const prev = previousAnalysis(f.mode, f.pair, new Date(f.opened_at));
  if (prev) {
    f.plan.bias = JSON.parse(JSON.stringify(planOf(prev).bias));
    f.biasFrom = prev.pair + ' · ' + clean(dfDay.format(new Date(prev.opened_at))) + ' ' + clean(dfTime.format(new Date(prev.opened_at)));
  } else if (f.biasFrom) { f.plan.bias = {}; f.biasFrom = null; }
}
function openEdit(t) {
  const r = t.result_r != null ? Number(t.result_r) : null;
  const m = t.result_money != null ? Number(t.result_money) : null;
  const ref = r != null ? r : m;
  S.form = {
    id: t.id, mode: t.mode, account_id: t.account_id || '',
    pair: t.pair, direction: t.direction,
    opened_at: toLocalInput(new Date(t.opened_at)), session: t.session || sessionFor(new Date(t.opened_at)), sessionManual: true,
    timeframe: t.timeframe || '',
    outcome: ref == null ? null : ref > 0 ? 'win' : ref < 0 ? 'loss' : 'be',
    r: numStr(r), money: numStr(m),
    entry: t.entry_price == null ? '' : String(t.entry_price), sl: t.stop_loss == null ? '' : String(t.stop_loss),
    tp: t.take_profit == null ? '' : String(t.take_profit), exit: t.exit_price == null ? '' : String(t.exit_price),
    setups: (t.setups || []).slice(), emotion: t.emotion || '', mistakes: (t.mistakes || []).slice(), notes: t.notes || '',
    shots: (t.screenshots || []).slice(), newFiles: [], removed: [],
    more: false,
    plan: JSON.parse(JSON.stringify(Object.assign({ bias: {} }, planOf(t)))), biasFrom: null
  };
  S.detail = null;
  ensureUrls(S.form.shots);
  render();
}
function closeForm() {
  if (S.form) S.form.newFiles.forEach((f) => URL.revokeObjectURL(f.url));
  S.form = null; render();
}
function signed(v, outcome) {
  const n = parseNum(v);
  if (outcome === 'be') return n == null ? 0 : 0;
  if (n == null) return null;
  if (outcome === 'loss') return -Math.abs(n);
  if (outcome === 'win') return Math.abs(n);
  return n;
}
async function saveForm() {
  const f = S.form;
  if (!f || S.busy) return;
  if (!f.pair) { toast('Kies een pair.'); return; }
  if (f.outcome && f.outcome !== 'be' && parseNum(f.r) == null && parseNum(f.money) == null) { toast('Vul het resultaat in R of $ in.'); return; }
  S.busy = true; render();
  const uid = S.session.user.id;
  const row = {
    mode: f.mode,
    account_id: f.account_id || null,
    pair: f.pair.toUpperCase(),
    direction: f.direction,
    opened_at: new Date(f.opened_at).toISOString(),
    session: f.session || null,
    timeframe: f.timeframe || null,
    result_r: f.outcome ? signed(f.r, f.outcome) : null,
    result_money: f.outcome ? (f.outcome === 'be' && parseNum(f.money) == null ? 0 : signed(f.money, f.outcome)) : null,
    entry_price: parseNum(f.entry), stop_loss: parseNum(f.sl), take_profit: parseNum(f.tp), exit_price: parseNum(f.exit),
    setups: f.setups, emotion: f.emotion || null, mistakes: f.mistakes, notes: f.notes.trim() || null,
    plan: cleanPlan(f.plan),
    updated_at: new Date().toISOString()
  };
  if (row.plan.bs_tf) row.timeframe = row.plan.bs_tf;
  try {
    let saved;
    if (f.id) {
      const { data, error } = await sb.from('trades').update(row).eq('id', f.id).select().single();
      if (error) throw error;
      saved = data;
    } else {
      const { data, error } = await sb.from('trades').insert(row).select().single();
      if (error) throw error;
      saved = data;
    }
    let shots = f.shots.slice();
    for (let i = 0; i < f.newFiles.length; i++) {
      const blob = await compress(f.newFiles[i].file);
      const path = uid + '/' + saved.id + '/' + Date.now() + '-' + i + '.jpg';
      const up = await sb.storage.from(BUCKET).upload(path, blob, { contentType: 'image/jpeg', upsert: false });
      if (up.error) throw up.error;
      shots.push(path);
    }
    if (f.removed.length) await sb.storage.from(BUCKET).remove(f.removed);
    const changed = f.newFiles.length || f.removed.length || (f.id && JSON.stringify(shots) !== JSON.stringify(saved.screenshots || []));
    if (changed) {
      const { data, error } = await sb.from('trades').update({ screenshots: shots }).eq('id', saved.id).select().single();
      if (error) throw error;
      saved = data;
    }
    S.trades = S.trades.filter((t) => t.id !== saved.id).concat([saved]).sort((a, b) => new Date(b.opened_at) - new Date(a.opened_at));
    f.newFiles.forEach((x) => URL.revokeObjectURL(x.url));
    S.form = null; S.busy = false;
    toast(f.id ? 'Trade bijgewerkt' : 'Trade opgeslagen');
  } catch (e) {
    console.error(e);
    S.busy = false;
    toast(/plan|kind|column/i.test(e.message || '') ? 'Database nog bijwerken: draai supabase-tradingplan.sql in Supabase.' : 'Opslaan mislukt: ' + (e.message || e));
  }
}
function cleanPlan(p) {
  const out = {};
  Object.keys(p || {}).forEach((k) => {
    const v = p[k];
    if (v === '' || v == null) return;
    if (k === 'poi_x' || k === 'poi_p' || k === 'partial_rr') { const n = parseNum(v); if (n != null) out[k] = n; return; }
    if (k === 'observation') { if (String(v).trim()) out[k] = String(v).trim(); return; }
    out[k] = v;
  });
  if (out.bias) { const b = {}; Object.keys(out.bias).forEach((tf) => { const x = out.bias[tf] || {}; if (x.liq || x.bal) b[tf] = { liq: x.liq || null, bal: x.bal || null }; }); out.bias = b; }
  return out;
}
async function deleteTrade(id) {
  const t = S.trades.find((x) => x.id === id);
  if (!t || !confirm('Deze trade verwijderen? Dit kan niet ongedaan worden.')) return;
  if ((t.screenshots || []).length) await sb.storage.from(BUCKET).remove(t.screenshots);
  const { error } = await sb.from('trades').delete().eq('id', id);
  if (error) { toast('Verwijderen mislukt: ' + error.message); return; }
  S.trades = S.trades.filter((x) => x.id !== id);
  S.detail = null;
  toast('Trade verwijderd');
}

/* ---------------- accounts ---------------- */
function openAccForm(a) {
  S.accForm = a ? {
    id: a.id, mode: a.mode, name: a.name, firm: a.firm || '', kind: a.kind || '',
    starting_balance: a.starting_balance == null ? '' : String(a.starting_balance),
    profit_target_pct: a.profit_target_pct == null ? '' : String(a.profit_target_pct),
    daily_loss_pct: a.daily_loss_pct == null ? '' : String(a.daily_loss_pct),
    max_drawdown_pct: a.max_drawdown_pct == null ? '' : String(a.max_drawdown_pct),
    own_daily_stop_losses: a.own_daily_stop_losses == null ? '' : String(a.own_daily_stop_losses),
    own_daily_stop_pct: a.own_daily_stop_pct == null ? '' : String(a.own_daily_stop_pct)
  } : { id: null, mode: S.mode, name: '', firm: '', kind: '', starting_balance: '', profit_target_pct: '', daily_loss_pct: '', max_drawdown_pct: '', own_daily_stop_losses: '', own_daily_stop_pct: '' };
  render();
}
async function saveAcc() {
  const f = S.accForm;
  if (!f || S.busy) return;
  if (!f.name.trim()) { toast('Geef het account een naam.'); return; }
  S.busy = true; render();
  const row = {
    mode: f.mode, name: f.name.trim(), firm: f.firm.trim() || null, kind: f.mode === 'live' ? (f.kind || null) : null,
    starting_balance: parseNum(f.starting_balance), profit_target_pct: parseNum(f.profit_target_pct),
    daily_loss_pct: parseNum(f.daily_loss_pct), max_drawdown_pct: parseNum(f.max_drawdown_pct),
    own_daily_stop_losses: parseNum(f.own_daily_stop_losses) == null ? null : Math.round(parseNum(f.own_daily_stop_losses)),
    own_daily_stop_pct: parseNum(f.own_daily_stop_pct)
  };
  const q = f.id ? sb.from('accounts').update(row).eq('id', f.id).select().single() : sb.from('accounts').insert(row).select().single();
  const { data, error } = await q;
  S.busy = false;
  if (error) { toast(/kind|column/i.test(error.message) ? 'Database nog bijwerken: draai supabase-tradingplan.sql in Supabase.' : 'Opslaan mislukt: ' + error.message); return; }
  S.accounts = S.accounts.filter((a) => a.id !== data.id).concat([data]);
  if (!f.id) { S.acc[data.mode] = data.id; savePrefs(); }
  S.accForm = null;
  toast(f.id ? 'Account bijgewerkt' : 'Account toegevoegd');
}
async function deleteAcc(id) {
  const a = accById(id);
  if (!a || !confirm('Account "' + a.name + '" verwijderen? Je trades blijven bewaard, maar zonder account.')) return;
  const { error } = await sb.from('accounts').delete().eq('id', id);
  if (error) { toast('Verwijderen mislukt: ' + error.message); return; }
  S.accounts = S.accounts.filter((x) => x.id !== id);
  S.trades.forEach((t) => { if (t.account_id === id) t.account_id = null; });
  if (S.acc[a.mode] === id) { S.acc[a.mode] = 'all'; savePrefs(); }
  S.accForm = null;
  toast('Account verwijderd');
}
function accountStatus(a) {
  const trades = S.trades.filter((t) => t.account_id === a.id);
  const money = trades.reduce((s, t) => s + (t.result_money != null ? Number(t.result_money) : 0), 0);
  const start = a.starting_balance != null ? Number(a.starting_balance) : null;
  const today = dayKey(new Date());
  const todays = trades.filter((t) => dayKey(new Date(t.opened_at)) === today);
  const todayMoney = todays.reduce((s, t) => s + (t.result_money != null ? Number(t.result_money) : 0), 0);
  const todayLosses = todays.filter((t) => (resultOf(t) || 0) < 0).length;
  const balance = start != null ? start + money : null;
  const dayStart = balance != null ? balance - todayMoney : null;
  const out = { trades, money, start, balance, todays, todayMoney, todayLosses, dayStart, days: new Set(trades.map((t) => dayKey(new Date(t.opened_at)))).size };
  if (start != null && a.profit_target_pct != null) { out.target = start * a.profit_target_pct / 100; out.targetPct = clamp(pct(money, out.target), 0, 100); }
  if (dayStart != null && a.daily_loss_pct != null) { out.dailyLimit = start * a.daily_loss_pct / 100; out.dailyUsed = Math.max(0, -todayMoney); out.dailyFloor = dayStart - out.dailyLimit; }
  if (start != null && a.max_drawdown_pct != null) { out.ddLimit = start * a.max_drawdown_pct / 100; out.ddFloor = start - out.ddLimit; out.ddUsed = Math.max(0, start - balance); out.ddRoom = balance - out.ddFloor; }
  if (a.own_daily_stop_losses != null) out.ownLeft = a.own_daily_stop_losses - todayLosses;
  if (a.own_daily_stop_pct != null && start != null) { out.ownPctLimit = start * a.own_daily_stop_pct / 100; out.ownPctHit = -todayMoney >= out.ownPctLimit; }
  return out;
}
function stopAlert(a, st) {
  if (!a || a.mode !== 'live') return '';
  if ((st.ownLeft != null && st.ownLeft <= 0) || st.ownPctHit) return '<div class="alert bad" role="status">' + I.warn + '<span><strong>Dagstop bereikt.</strong> Stop met handelen voor vandaag.</span></div>';
  if (st.ownLeft === 1) return '<div class="alert" role="status">' + I.warn + '<span>Nog <strong>1 verliestrade</strong> tot je eigen dagstop. Daarna stop je vandaag.</span></div>';
  if (st.dailyLimit != null && st.dailyUsed >= st.dailyLimit * 0.75) return '<div class="alert bad" role="status">' + I.warn + '<span>Je zit op <strong>' + pct(st.dailyUsed, st.dailyLimit) + '%</strong> van je maximale dagverlies.</span></div>';
  return '';
}

/* ---------------- stats ---------------- */
function computeStats(list) {
  const closed = list.filter((t) => t.result_r != null).slice().sort((a, b) => new Date(a.opened_at) - new Date(b.opened_at));
  const rs = closed.map((t) => Number(t.result_r));
  const wins = rs.filter((r) => r > 0), losses = rs.filter((r) => r < 0);
  const total = rs.reduce((s, r) => s + r, 0);
  const gw = wins.reduce((s, r) => s + r, 0), gl = Math.abs(losses.reduce((s, r) => s + r, 0));
  let peak = 0, cum = 0, maxDD = 0, ws = 0, lsk = 0, bw = 0, bl = 0;
  const curve = [0];
  rs.forEach((r) => {
    cum += r; curve.push(cum);
    peak = Math.max(peak, cum); maxDD = Math.max(maxDD, peak - cum);
    if (r > 0) { ws++; lsk = 0; } else if (r < 0) { lsk++; ws = 0; } else { ws = 0; lsk = 0; }
    bw = Math.max(bw, ws); bl = Math.max(bl, lsk);
  });
  const money = list.reduce((s, t) => s + (t.result_money != null ? Number(t.result_money) : 0), 0);
  const groupBy = (keyFn) => {
    const m = {};
    closed.forEach((t) => {
      const keys = [].concat(keyFn(t)).filter(Boolean);
      keys.forEach((k) => { m[k] = m[k] || { n: 0, r: 0, w: 0 }; m[k].n++; m[k].r += Number(t.result_r); if (Number(t.result_r) > 0) m[k].w++; });
    });
    return Object.keys(m).map((k) => ({ k, ...m[k] })).sort((a, b) => b.r - a.r);
  };
  return {
    n: list.length, closed: closed.length, wins: wins.length, losses: losses.length, be: rs.length - wins.length - losses.length,
    winrate: wins.length + losses.length ? Math.round((wins.length / (wins.length + losses.length)) * 100) : null,
    total, avg: rs.length ? total / rs.length : null,
    avgWin: wins.length ? gw / wins.length : null, avgLoss: losses.length ? -gl / losses.length : null,
    pf: gl ? gw / gl : (gw ? Infinity : null), maxDD, bw, bl, curve, money,
    bySession: groupBy((t) => t.session), byPair: groupBy((t) => t.pair), bySetup: groupBy((t) => t.setups),
    byMistake: groupBy((t) => allViolations(t)).sort((a, b) => a.r - b.r),
    byBias: groupBy((t) => { const r = biasResult(planOf(t), t.direction); return r.state === 'aplus' ? 'A+' : r.state === 'combo' ? r.label : r.state === 'empty' ? null : 'Geen geldige bias'; }),
    byPoi: groupBy((t) => (planOf(t).poi_tf ? TF_LABEL[planOf(t).poi_tf] + ' POI' : null)),
    byBs: groupBy((t) => (planOf(t).bs_tf ? planOf(t).bs_tf + ' BS' : null)),
    byEntry: groupBy((t) => (planOf(t).entry_type === 'direct' ? 'Direct op BS' : planOf(t).entry_type === 'retrace' ? 'Retrace + candle close' : null)),
    byMgmt: groupBy((t) => ({ be: 'BE', partial: 'Partials', run: 'Laten lopen' })[planOf(t).mgmt] || null),
    byPlan: groupBy((t) => (planChecks(t).total ? (allViolations(t).length ? 'Met fouten' : 'Volgens plan') : null)),
    byStrong: groupBy((t) => (planOf(t).poi_tf ? (poiStrong(t) ? 'Sterke POI' : 'Overige POI') : null)),
    closedList: closed,
    byWeekday: groupBy((t) => ['Zo', 'Ma', 'Di', 'Wo', 'Do', 'Vr', 'Za'][new Date(t.opened_at).getDay()]).sort((a, b) => ['Ma', 'Di', 'Wo', 'Do', 'Vr', 'Za', 'Zo'].indexOf(a.k) - ['Ma', 'Di', 'Wo', 'Do', 'Vr', 'Za', 'Zo'].indexOf(b.k))
  };
}

/* ---------------- views ---------------- */
function segHtml(small) {
  return '<div class="seg' + (small ? ' small' : '') + '" role="group" aria-label="Modus">' +
    '<button type="button" data-a="mode" data-v="live" aria-pressed="' + (S.mode === 'live') + '" class="' + (S.mode === 'live' ? 'on-live' : '') + '">LIVE</button>' +
    '<button type="button" data-a="mode" data-v="backtest" aria-pressed="' + (S.mode === 'backtest') + '" class="' + (S.mode === 'backtest' ? 'on-backtest' : '') + '">BACKTEST</button></div>';
}
function accSelectHtml() {
  const accId = currentAccId();
  const accs = accountsOf(S.mode);
  const opts = ['<option value="all"' + (accId === 'all' ? ' selected' : '') + '>' + (S.mode === 'live' ? 'Alle accounts' : 'Alle backtests') + '</option>']
    .concat(accs.map((a) => '<option value="' + a.id + '"' + (accId === a.id ? ' selected' : '') + '>' + esc(a.name) + '</option>'));
  return '<div class="row grow"><span class="dot"></span><div class="select-wrap grow"><select class="select" data-filter="acc" aria-label="Account">' + opts.join('') + '</select></div></div>';
}
function navBtn(v, label) {
  return '<button type="button" class="navbtn' + (S.view === v ? ' active' : '') + '" data-a="view" data-v="' + v + '">' + I[v] + '<span>' + label + '</span></button>';
}
function sideLink(v, label) {
  return '<button type="button" class="side-link' + (S.view === v ? ' active' : '') + '" data-a="view" data-v="' + v + '">' + I[v] + label + '</button>';
}
const VIEW_TITLES = { trades: 'Trades', stats: 'Statistieken', accounts: 'Accounts', more: 'Meer' };

function shellHtml() {
  let body = '';
  if (!S.loaded) body = S.loading ? '<div class="empty"><div class="spinner"></div></div>' : '<div class="empty"><b>Kon je gegevens niet laden</b><button class="btn" data-a="reload">Opnieuw proberen</button></div>';
  else if (S.view === 'trades') body = tradesView();
  else if (S.view === 'stats') body = statsView();
  else if (S.view === 'accounts') body = accountsView();
  else body = moreView();
  return '<div class="shell">' +
    '<aside class="sidebar">' +
      '<div class="brand"><span class="brand-mark">' + I.mark + '</span>Trading Journal</div>' +
      segHtml(true) +
      '<nav class="side-nav" aria-label="Hoofdmenu">' + sideLink('trades', 'Trades') + sideLink('stats', 'Statistieken') + sideLink('accounts', 'Accounts') + sideLink('more', 'Meer') + '</nav>' +
      '<div class="side-foot"><button type="button" class="btn primary" data-a="new">+ Nieuwe trade</button></div>' +
    '</aside>' +
    '<div class="main">' +
      '<header class="topbar">' + segHtml(false) +
        '<div class="row between" style="width:100%;gap:12px"><h1 class="desk-title">' + VIEW_TITLES[S.view] + '</h1>' + accSelectHtml() + '</div>' +
      '</header>' +
      '<main class="content">' + body + '</main>' +
    '</div>' +
    '<nav class="bottomnav" aria-label="Hoofdmenu">' + navBtn('trades', 'Trades') + navBtn('stats', 'Statistieken') +
      '<button type="button" class="fab" data-a="new" aria-label="Nieuwe trade">' + I.plus + '</button>' +
      navBtn('accounts', 'Accounts') + navBtn('more', 'Meer') + '</nav>' +
  '</div>';
}

function filterChips() {
  const pairs = Array.from(new Set(filteredTrades({ ignorePair: true }).map((t) => t.pair)));
  if (S.pair !== 'all' && pairs.indexOf(S.pair) < 0) pairs.push(S.pair);
  const periods = [['all', 'Alles'], ['week', 'Deze week'], ['month', 'Deze maand']];
  return '<div class="chips">' +
    periods.map((p) => '<button type="button" class="chip' + (S.period === p[0] ? ' on' : '') + '" data-a="period" data-v="' + p[0] + '">' + p[1] + '</button>').join('') +
    (pairs.length > 1 || S.pair !== 'all' ? '<span style="width:1px;background:#2A2A30;margin:4px 2px"></span>' +
      '<button type="button" class="chip' + (S.pair === 'all' ? ' on' : '') + '" data-a="pair" data-v="all">Alle pairs</button>' +
      pairs.map((p) => '<button type="button" class="chip' + (S.pair === p ? ' on' : '') + '" data-a="pair" data-v="' + esc(p) + '">' + miniLogo(p) + esc(p) + '</button>').join('') : '') +
  '</div>';
}
function kpiHtml(l, v, c, s) {
  return '<div class="kpi"><span class="l">' + l + '</span><span class="v ' + (c || '') + '">' + v + '</span>' + (s ? '<span class="s">' + s + '</span>' : '') + '</div>';
}
function tradeCard(t) {
  const r = t.result_r != null ? Number(t.result_r) : null;
  const m = t.result_money != null ? Number(t.result_money) : null;
  const ref = resultOf(t);
  const d = new Date(t.opened_at);
  const acc = accById(t.account_id);
  const meta = [clean(dfTime.format(d)), t.session, t.timeframe].filter(Boolean).join(' · ');
  const pc = planChecks(t);
  const tags = planTags(t).concat(t.setups || []).slice(0, 3).map((s) => '<span class="tag">' + esc(s) + '</span>').join('') +
    (pc.total ? '<span class="tag ' + (pc.passed === pc.total ? 'tag-ok' : 'tag-bad') + '">plan ' + pc.passed + '/' + pc.total + '</span>' : '');
  const shots = (t.screenshots || []).length ? '<span class="cam">' + I.cam + (t.screenshots || []).length + '</span>' : '';
  return '<button type="button" class="trade" data-a="open" data-v="' + t.id + '">' + assetLogo(t.pair) +
    '<div class="mid"><div class="row"><span class="pair">' + esc(t.pair) + '</span><span class="dir ' + t.direction + '">' + t.direction.toUpperCase() + '</span>' + shots + '</div>' +
    '<span class="meta">' + esc(meta) + (currentAccId() === 'all' && acc ? ' · ' + esc(acc.name) : '') + '</span>' +
    (tags ? '<div class="row wrap" style="gap:4px">' + tags + '</div>' : '') + '</div>' +
    '<div class="res"><span class="r ' + cls(ref) + '">' + (r != null ? fmtR(r) : ref == null ? 'Open' : '') + '</span><span class="m ' + cls(ref) + '">' + (m != null ? fmtMoney(m) : '') + '</span></div>' +
  '</button>';
}
function tradesView() {
  const list = filteredTrades();
  const st = computeStats(list);
  const accId = currentAccId();
  const acc = accId !== 'all' ? accById(accId) : null;
  let html = '';
  if (acc) html += stopAlert(acc, accountStatus(acc));
  html += '<div class="kpis">' + kpiHtml('Trades', st.n) + kpiHtml('Winrate', st.winrate == null ? '–' : st.winrate + '%') +
    kpiHtml('Totaal R', fmtR(st.total), cls(st.total)) + kpiHtml('Resultaat', fmtMoney(st.money), cls(st.money)) + '</div>';
  html += filterChips();
  if (!list.length) {
    const none = !S.trades.some((t) => t.mode === S.mode);
    html += '<div class="empty"><b>' + (none ? (S.mode === 'live' ? 'Nog geen live trades' : 'Nog geen backtest-trades') : 'Geen trades met deze filters') + '</b>' +
      '<span>' + (none ? 'Tik op + om je eerste trade te loggen.' : 'Pas de filters aan of voeg een trade toe.') + '</span>' +
      (none && !accountsOf(S.mode).length ? '<button class="btn" data-a="acc-new">' + (S.mode === 'live' ? 'Eerst je prop firm-account toevoegen' : 'Backtest-set aanmaken') + '</button>' : '') + '</div>';
    return html;
  }
  const groups = [];
  const map = {};
  list.forEach((t) => {
    const d = new Date(t.opened_at); const k = dayKey(d);
    if (!map[k]) { map[k] = { label: dayLabel(d), trades: [], r: 0, has: false }; groups.push(map[k]); }
    map[k].trades.push(t);
    if (t.result_r != null) { map[k].r += Number(t.result_r); map[k].has = true; }
  });
  html += groups.map((g) => '<section class="group"><div class="group-head"><span class="d">' + esc(g.label) + '</span><span class="t ' + cls(g.has ? g.r : null) + '">' + (g.has ? fmtR(g.r) : '') + '</span></div>' +
    '<div class="trade-grid">' + g.trades.map(tradeCard).join('') + '</div></section>').join('');
  return html;
}
function barsHtml(rows, opts) {
  const o = opts || {};
  if (!rows.length) return o.empty === '' ? '' : '<span class="hint">' + (o.empty || 'Nog geen gegevens.') + '</span>';
  const max = Math.max.apply(null, rows.map((x) => Math.abs(x.r))) || 1;
  return '<div class="bars">' + rows.map((x) => {
    const w = Math.max(2, Math.round((Math.abs(x.r) / max) * 100));
    const col = x.r > 0 ? 'var(--win)' : x.r < 0 ? 'var(--loss)' : 'var(--muted)';
    return '<span class="n">' + (o.logo ? miniLogo(x.k) + ' ' : '') + esc(x.k) + ' <span class="muted">· ' + x.n + (o.wr ? ' · ' + Math.round((x.w / x.n) * 100) + '%' : '') + '</span></span><div class="track"><div class="fill" style="width:' + w + '%;background:' + col + '"></div></div><span class="val ' + cls(x.r) + '">' + fmtR(x.r) + '</span>';
  }).join('') + '</div>';
}
function matrixHtml(closed) {
  const rows = TFS.map(([k]) => k), cols = BS_TFS;
  const cell = {};
  let any = false;
  closed.forEach((t) => { const p = planOf(t); if (!p.poi_tf || !p.bs_tf) return; any = true; const key = p.poi_tf + '|' + p.bs_tf; cell[key] = cell[key] || { n: 0, r: 0, w: 0 }; cell[key].n++; cell[key].r += Number(t.result_r); if (Number(t.result_r) > 0) cell[key].w++; });
  if (!any) return '';
  const usedRows = rows.filter((r) => cols.some((c) => cell[r + '|' + c]));
  return '<div class="card"><h3>POI × balance shift</h3><span class="hint">Totaal R · winrate · aantal trades</span><div class="matrix" style="grid-template-columns:64px repeat(' + cols.length + ',minmax(0,1fr))"><span></span>' +
    cols.map((c) => '<span class="mh">' + c + '</span>').join('') +
    usedRows.map((r) => '<span class="mh" style="text-align:left">' + TF_LABEL[r] + '</span>' + cols.map((c) => { const x = cell[r + '|' + c]; return x ? '<span class="mc ' + cls(x.r) + '"><b>' + fmtR(x.r) + '</b><small>' + Math.round((x.w / x.n) * 100) + '% · ' + x.n + '</small></span>' : '<span class="mc empty">–</span>'; }).join('')).join('') +
  '</div></div>';
}
function curveSvg(curve) {
  if (curve.length < 2) return '<span class="hint">De equity curve verschijnt zodra je trades met een R-resultaat hebt.</span>';
  const W = 330, H = 120, pad = 8;
  const min = Math.min.apply(null, curve), max = Math.max.apply(null, curve);
  const span = max - min || 1;
  const x = (i) => (i / (curve.length - 1)) * W;
  const y = (v) => pad + (1 - (v - min) / span) * (H - 2 * pad);
  const pts = curve.map((v, i) => x(i).toFixed(1) + ',' + y(v).toFixed(1)).join(' ');
  const last = curve[curve.length - 1];
  return '<svg role="img" aria-label="Equity curve van 0 naar ' + esc(fmtR(last)) + '" width="100%" height="' + H + '" viewBox="0 0 ' + W + ' ' + H + '" preserveAspectRatio="none" fill="none">' +
    '<line x1="0" y1="' + y(0).toFixed(1) + '" x2="' + W + '" y2="' + y(0).toFixed(1) + '" stroke="#2A2A30" stroke-dasharray="3 4" vector-effect="non-scaling-stroke"/>' +
    '<polyline points="' + pts + '" stroke="var(--accent)" stroke-width="2" stroke-linejoin="round" stroke-linecap="round" vector-effect="non-scaling-stroke"/></svg>' +
    '<div class="row between hint"><span>Start 0R</span><span>Hoogste ' + fmtR(max) + ' · Nu <span class="' + cls(last) + '">' + fmtR(last) + '</span></span></div>';
}
function statsTabs() {
  return '<div class="tabs" role="group" aria-label="Weergave">' +
    '<button type="button" data-a="stats-tab" data-v="week" aria-pressed="' + (S.statsTab === 'week') + '" class="' + (S.statsTab === 'week' ? 'on' : '') + '">Weekreview</button>' +
    '<button type="button" data-a="stats-tab" data-v="all" aria-pressed="' + (S.statsTab === 'all') + '" class="' + (S.statsTab === 'all' ? 'on' : '') + '">Totaal</button></div>';
}
function statsView() {
  if (S.statsTab === 'week') return statsTabs() + weekView();
  const list = filteredTrades();
  const s = computeStats(list);
  let html = statsTabs() + filterChips();
  if (!s.closed) return html + '<div class="empty"><b>Nog geen statistieken</b><span>Log trades met een resultaat in R, dan verschijnen hier je cijfers.</span></div>';
  html += '<div class="kpis three">' +
    kpiHtml('Winrate', s.winrate == null ? '–' : s.winrate + '%', '', s.wins + ' W · ' + s.losses + ' V' + (s.be ? ' · ' + s.be + ' BE' : '')) +
    kpiHtml('Totaal', fmtR(s.total), cls(s.total), s.closed + ' trades') +
    kpiHtml('Expectancy', fmtR2(s.avg), cls(s.avg), 'per trade') +
    kpiHtml('Profit factor', s.pf == null ? '–' : s.pf === Infinity ? '∞' : s.pf.toFixed(2).replace('.', ','), '', fmtR(s.avgWin) + ' / ' + fmtR(s.avgLoss)) +
    kpiHtml('Max drawdown', s.maxDD ? fmtR(-s.maxDD) : '0R', s.maxDD ? 'loss' : '', 'piek tot dal') +
    kpiHtml('Reeksen', s.bw + ' / ' + s.bl, '', 'winst / verlies') + '</div>';
  html += '<div class="card"><div class="row between"><h3>Equity curve</h3><span class="hint">in R</span></div>' + curveSvg(s.curve) + '</div>';
  const planEmpty = 'Vul de plan-check in bij je trades om dit te zien.';
  html += '<div class="sec-head" style="margin-top:4px"><span>Tradingplan</span><small>Wat werkt in jouw plan</small></div>';
  html += '<div class="card"><h3>Volgens plan vs met fouten</h3>' + barsHtml(s.byPlan, { empty: planEmpty, wr: true }) + '</div>';
  html += '<div class="card"><h3>Per biascombinatie</h3>' + barsHtml(s.byBias, { empty: planEmpty, wr: true }) + '</div>';
  html += '<div class="card"><h3>Per POI-timeframe</h3>' + barsHtml(s.byPoi, { empty: planEmpty, wr: true }) + barsHtml(s.byStrong, { empty: '', wr: true }) + '</div>';
  html += '<div class="card"><h3>Per balance shift</h3>' + barsHtml(s.byBs, { empty: planEmpty, wr: true }) + '</div>';
  html += matrixHtml(s.closedList);
  html += '<div class="card"><h3>Per entry-type</h3>' + barsHtml(s.byEntry, { empty: planEmpty, wr: true }) + '</div>';
  html += '<div class="card"><h3>Per management</h3>' + barsHtml(s.byMgmt, { empty: planEmpty, wr: true }) + '</div>';
  html += '<div class="sec-head" style="margin-top:4px"><span>Overig</span></div>';
  html += '<div class="card"><h3>Per sessie</h3>' + barsHtml(s.bySession) + '</div>';
  html += '<div class="card"><h3>Per pair</h3>' + barsHtml(s.byPair, { logo: true }) + '</div>';
  html += '<div class="card"><h3>Per setup</h3>' + barsHtml(s.bySetup, { empty: 'Voeg setups toe bij "Meer details" om te zien welke het best werken.' }) + '</div>';
  html += '<div class="card"><h3>Per weekdag</h3>' + barsHtml(s.byWeekday) + '</div>';
  html += '<div class="card"><h3>Wat kost mij het meest</h3>' + (s.byMistake.length ? s.byMistake.map((m) =>
    '<div class="row between" style="font-size:13px"><span>' + esc(m.k) + ' <span class="muted">· ' + m.n + ' trade' + (m.n === 1 ? '' : 's') + '</span></span><span class="' + cls(m.r) + '">' + fmtR(m.r) + '</span></div>').join('')
    : '<span class="hint">Markeer fouten bij je trades (FOMO, te vroeg ingestapt…) om te zien wat je het meest kost.</span>') + '</div>';
  return html;
}
/* ---------------- weekreview ---------------- */
function weekStart(offset) { const d = startOfWeek(new Date()); d.setDate(d.getDate() + offset * 7); return d; }
function isoWeek(d) {
  const t = new Date(Date.UTC(d.getFullYear(), d.getMonth(), d.getDate()));
  const day = t.getUTCDay() || 7; t.setUTCDate(t.getUTCDate() + 4 - day);
  const y = new Date(Date.UTC(t.getUTCFullYear(), 0, 1));
  return Math.ceil(((t - y) / 86400000 + 1) / 7);
}
function baseTrades() {
  const accId = currentAccId();
  let list = S.trades.filter((t) => t.mode === S.mode);
  if (accId !== 'all') list = list.filter((t) => t.account_id === accId);
  return list;
}
function tradesInWeek(offset) {
  const from = weekStart(offset); const to = new Date(from); to.setDate(to.getDate() + 7);
  return baseTrades().filter((t) => { const d = new Date(t.opened_at); return d >= from && d < to; });
}
function reviewFor(mode, key) { return S.reviews.find((r) => r.mode === mode && r.week_start === key); }
function ensureDraft(key) {
  const k = S.mode + '|' + key;
  if (S.rv && S.rv.key === k) return S.rv;
  const r = reviewFor(S.mode, key);
  S.rv = { key: k, week_start: key, went_well: r ? r.went_well || '' : '', improve: r ? r.improve || '' : '', focus: r ? r.focus || '' : '', discipline: r ? r.discipline : null, dirty: false };
  return S.rv;
}
async function saveReview() {
  const d = S.rv;
  if (!d || S.busy) return;
  S.busy = true; render();
  const row = { user_id: S.session.user.id, mode: S.mode, week_start: d.week_start, went_well: d.went_well.trim() || null, improve: d.improve.trim() || null, focus: d.focus.trim() || null, discipline: d.discipline, updated_at: new Date().toISOString() };
  const { data, error } = await sb.from('weekly_reviews').upsert(row, { onConflict: 'user_id,mode,week_start' }).select().single();
  S.busy = false;
  if (error) { toast('Opslaan mislukt: ' + error.message); return; }
  S.reviews = S.reviews.filter((r) => r.id !== data.id).concat([data]);
  d.dirty = false;
  toast('Weekreview opgeslagen');
}
function deltaTxt(cur, prev, fmt, suffix) {
  if (prev == null || cur == null) return '';
  const dlt = cur - prev;
  if (Math.abs(dlt) < 1e-9) return 'gelijk aan vorige week';
  return '<span class="' + cls(dlt) + '">' + fmt(dlt) + '</span> ' + (suffix || 't.o.v. vorige week');
}
function weekView() {
  const off = S.weekOffset;
  const start = weekStart(off); const end = new Date(start); end.setDate(end.getDate() + 6);
  const key = dayKey(start);
  const list = tradesInWeek(off);
  const prevList = tradesInWeek(off - 1);
  const s = computeStats(list);
  const p = computeStats(prevList);
  const dm = new Intl.DateTimeFormat('nl-NL', { day: 'numeric', month: 'short' });
  const range = clean(dm.format(start)) + ' – ' + clean(dm.format(end));
  let html = '<div class="weeknav"><button type="button" class="iconbtn" data-a="wk-prev" aria-label="Vorige week">' + I.back + '</button>' +
    '<div class="wk-title"><b>Week ' + isoWeek(start) + (start.getFullYear() !== new Date().getFullYear() ? ' · ' + start.getFullYear() : '') + '</b><span>' + range + (off === 0 ? ' · deze week' : off === -1 ? ' · vorige week' : '') + '</span></div>' +
    '<button type="button" class="iconbtn" data-a="wk-next" aria-label="Volgende week"' + (off >= 0 ? ' disabled style="opacity:.35"' : '') + '><span style="display:flex;transform:rotate(180deg)">' + I.back + '</span></button></div>';
  if (off !== 0) html += '<button type="button" class="chip" data-a="wk-now" style="align-self:flex-start">Naar deze week</button>';

  const prevKey = dayKey(weekStart(off - 1));
  const prevRev = reviewFor(S.mode, prevKey);
  if (prevRev && prevRev.focus) html += '<div class="card focus-card"><span class="lab-sm">Je focus voor deze week</span><div style="white-space:pre-wrap;font-size:15px">' + esc(prevRev.focus) + '</div></div>';

  if (!list.length) {
    html += '<div class="card"><span class="hint">' + (off === 0 ? 'Nog geen trades deze week. Je kunt je review alvast beginnen.' : 'Geen trades in deze week.') + '</span></div>';
  } else {
    const clean0 = list.filter((t) => !allViolations(t).length).length;
    const planPct = Math.round((clean0 / list.length) * 100);
    const days = {};
    list.forEach((t) => { if (t.result_r == null) return; const k = dayKey(new Date(t.opened_at)); days[k] = (days[k] || 0) + Number(t.result_r); });
    const dayNames = ['Ma', 'Di', 'Wo', 'Do', 'Vr', 'Za', 'Zo'];
    const dayRows = dayNames.map((n, i) => { const d = new Date(start); d.setDate(d.getDate() + i); const k = dayKey(d); const cnt = list.filter((t) => dayKey(new Date(t.opened_at)) === k).length; return { k: n, n: cnt, r: days[k] || 0, has: cnt > 0 }; });
    const best = dayRows.filter((x) => x.has).sort((a, b) => b.r - a.r)[0];
    html += '<div class="kpis">' +
      kpiHtml('Trades', s.n, '', deltaTxt(s.n, prevList.length ? p.n : null, (v) => (v > 0 ? '+' : '−') + Math.abs(v), 'vs vorige')) +
      kpiHtml('Winrate', s.winrate == null ? '–' : s.winrate + '%', '', s.wins + ' W · ' + s.losses + ' V') +
      kpiHtml('Totaal R', fmtR(s.total), cls(s.total), deltaTxt(s.total, prevList.length ? p.total : null, fmtR, 'vs vorige')) +
      kpiHtml('Resultaat', fmtMoney(s.money), cls(s.money), deltaTxt(s.money, prevList.length ? p.money : null, fmtMoney, 'vs vorige')) + '</div>';
    html += '<div class="kpis three">' +
      kpiHtml('Volgens plan', planPct + '%', planPct >= 80 ? 'win' : planPct < 50 ? 'loss' : '', clean0 + ' van ' + list.length + ' zonder fouten') +
      kpiHtml('Expectancy', fmtR2(s.avg), cls(s.avg), 'per trade') +
      kpiHtml('Beste dag', best ? best.k : '–', '', best ? '<span class="' + cls(best.r) + '">' + fmtR(best.r) + '</span>' : '') + '</div>';
    const maxD = Math.max.apply(null, dayRows.map((x) => Math.abs(x.r))) || 1;
    html += '<div class="card"><h3>Per dag</h3><div class="bars">' + dayRows.map((x) => {
      const w = x.has ? Math.max(2, Math.round((Math.abs(x.r) / maxD) * 100)) : 0;
      const col = x.r > 0 ? 'var(--win)' : x.r < 0 ? 'var(--loss)' : 'var(--muted)';
      return '<span class="n">' + x.k + (x.has ? ' <span class="muted">· ' + x.n + '</span>' : '') + '</span><div class="track">' + (x.has ? '<div class="fill" style="width:' + w + '%;background:' + col + '"></div>' : '') + '</div><span class="val ' + (x.has ? cls(x.r) : 'be') + '">' + (x.has ? fmtR(x.r) : '–') + '</span>';
    }).join('') + '</div></div>';
    const closed = list.filter((t) => t.result_r != null).slice().sort((a, b) => Number(b.result_r) - Number(a.result_r));
    if (closed.length) {
      html += '<div class="field"><span class="lab">Beste trade</span>' + tradeCard(closed[0]) + '</div>';
      if (closed.length > 1 && Number(closed[closed.length - 1].result_r) < Number(closed[0].result_r)) html += '<div class="field"><span class="lab">Slechtste trade</span>' + tradeCard(closed[closed.length - 1]) + '</div>';
    }
    html += '<div class="card"><h3>Fouten deze week</h3>' + (s.byMistake.length ? s.byMistake.map((m) =>
      '<div class="row between" style="font-size:13px"><span>' + esc(m.k) + ' <span class="muted">· ' + m.n + 'x</span></span><span class="' + cls(m.r) + '">' + fmtR(m.r) + '</span></div>').join('')
      : '<span class="hint">Geen fouten gemarkeerd deze week. Sterk, als dat klopt.</span>') + '</div>';
    if (s.bySetup.length) html += '<div class="card"><h3>Setups deze week</h3>' + barsHtml(s.bySetup) + '</div>';
  }

  // reflectie
  if (S.reviewsMissing) {
    html += '<div class="card"><h3>Jouw review</h3><span class="hint">Om je weekreview op te slaan moet de database nog één keer bijgewerkt worden: draai <b>supabase-weekreview.sql</b> in de SQL Editor van Supabase en ververs de app.</span></div>';
    return html;
  }
  const d = ensureDraft(key);
  const saved = reviewFor(S.mode, key);
  const ta = (k, label, ph) => '<label class="field"><span class="lab">' + label + '</span><textarea class="textarea" data-rf="' + k + '" rows="3" placeholder="' + esc(ph) + '" style="min-height:96px">' + esc(d[k]) + '</textarea></label>';
  html += '<div class="card" style="gap:16px"><div class="row between"><h3>Jouw review</h3><span class="hint">' + (saved ? 'Opgeslagen · ' + clean(dfDay.format(new Date(saved.updated_at))) : 'Nog niet opgeslagen') + '</span></div>' +
    '<div class="field"><span class="lab">Hoe gedisciplineerd was je? (1–5)</span><div class="grid5">' +
      [1, 2, 3, 4, 5].map((n) => '<button type="button" class="opt' + (d.discipline === n ? ' on' : '') + '" data-a="rv-disc" data-v="' + n + '" aria-pressed="' + (d.discipline === n) + '">' + n + '</button>').join('') + '</div></div>' +
    ta('went_well', 'Wat ging goed?', 'Bijv. alleen A+ setups genomen, rustig gebleven na een verlies') +
    ta('improve', 'Wat kan beter?', 'Bijv. te vroeg ingestapt voor de sweep, geen trade tijdens nieuws') +
    ta('focus', 'Focus voor volgende week', 'Eén concreet punt, bijv. wachten op M15-close boven het level') +
    '<button type="button" class="btn primary" data-a="rv-save" style="height:50px"' + (S.busy ? ' disabled' : '') + '>' + (S.busy ? 'Opslaan…' : 'Review opslaan') + '</button></div>';
  return html;
}
function monitorHtml(a) {
  const st = accountStatus(a);
  let h = stopAlert(a, st);
  h += '<div class="kpis" style="grid-template-columns:repeat(2,minmax(0,1fr))">' +
    kpiHtml('Balans', st.balance == null ? '–' : fmtBal(st.balance), '', st.start != null ? '<span class="' + cls(st.money) + '">' + fmtMoney(st.money) + ' · ' + (st.start ? sign(st.money) + Math.abs(st.money / st.start * 100).toFixed(2).replace('.', ',') + '%' : '') + '</span>' : 'Vul een startbalans in') +
    kpiHtml('Vandaag', fmtMoney(st.todayMoney), cls(st.todayMoney), st.todays.length + ' trade' + (st.todays.length === 1 ? '' : 's')) + '</div>';
  const bar = (title, right, w, col, sub) => '<div style="display:flex;flex-direction:column;gap:6px"><div class="row between" style="font-size:14px"><span style="font-weight:600">' + title + '</span><span style="color:var(--text-2)">' + right + '</span></div><div class="progress"><div style="width:' + w + '%;background:' + col + '"></div></div><span class="hint">' + sub + '</span></div>';
  const rows = [];
  if (st.target != null) rows.push(bar('Winstdoel ' + nf.format(a.profit_target_pct) + '%', fmtBal(Math.max(0, st.money)) + ' / ' + fmtBal(st.target), st.targetPct, 'var(--live)', st.money >= st.target ? 'Doel gehaald!' : 'Nog ' + fmtBal(st.target - st.money) + ' te gaan · ' + st.targetPct + '%'));
  if (st.dailyLimit != null) rows.push(bar('Dagverlies max ' + nf.format(a.daily_loss_pct) + '%', fmtBal(st.dailyUsed) + ' / ' + fmtBal(st.dailyLimit), clamp(pct(st.dailyUsed, st.dailyLimit), 0, 100), st.dailyUsed >= st.dailyLimit * 0.75 ? 'var(--loss)' : '#71717A', 'Dagstart ' + fmtBal(st.dayStart) + ' · ondergrens vandaag ' + fmtBal(st.dailyFloor)));
  if (st.ddLimit != null) rows.push(bar('Max drawdown ' + nf.format(a.max_drawdown_pct) + '%', fmtBal(st.ddUsed) + ' / ' + fmtBal(st.ddLimit), clamp(pct(st.ddUsed, st.ddLimit), 0, 100), st.ddUsed >= st.ddLimit * 0.75 ? 'var(--loss)' : '#71717A', 'Nooit onder ' + fmtBal(st.ddFloor) + ' · ruimte nu ' + fmtBal(st.ddRoom)));
  if (a.own_daily_stop_losses != null) rows.push(bar('Eigen dagstop', st.todayLosses + ' / ' + a.own_daily_stop_losses + ' verliezers', clamp(pct(st.todayLosses, a.own_daily_stop_losses), 0, 100), st.ownLeft <= 1 ? 'var(--warn)' : '#71717A', 'Max ' + a.own_daily_stop_losses + ' verliestrades' + (a.own_daily_stop_pct != null ? ' of ' + nf.format(a.own_daily_stop_pct) + '% per dag' : ' per dag')));
  if (rows.length) h += '<div class="card" style="gap:16px">' + rows.join('') + '</div>';
  else h += '<div class="card"><span class="hint">Vul je prop firm-regels in (startbalans, winstdoel, dagverlies, drawdown) om hier je voortgang en limieten te zien.</span><button class="btn" data-a="acc-edit" data-v="' + a.id + '">Regels invullen</button></div>';
  h += '<div class="card-list"><div class="li"><span>Handelsdagen</span><span style="color:var(--text-2)">' + st.days + '</span></div><div class="li"><span>Trades totaal</span><span style="color:var(--text-2)">' + st.trades.length + '</span></div><div class="li"><span>Dag telt als</span><span style="color:var(--text-2)">kalenderdag (NL-tijd)</span></div></div>';
  return h;
}
function accountsView() {
  const accs = accountsOf(S.mode);
  const accId = currentAccId();
  let html = '';
  const sel = accId !== 'all' ? accById(accId) : null;
  if (sel && sel.mode === 'live') html += '<div class="row between"><h2 style="margin:0;font-size:16px">' + esc(sel.name) + '</h2><button class="btn ghost" data-a="acc-edit" data-v="' + sel.id + '">Bewerken</button></div>' + monitorHtml(sel);
  html += '<div class="row between" style="margin-top:4px"><h2 style="margin:0;font-size:16px">' + (S.mode === 'live' ? 'Live accounts' : 'Backtest-sets') + '</h2><button class="btn" data-a="acc-new">+ Nieuw</button></div>';
  if (!accs.length) {
    html += '<div class="empty"><b>' + (S.mode === 'live' ? 'Nog geen accounts' : 'Nog geen backtest-sets') + '</b><span>' + (S.mode === 'live' ? 'Voeg bijvoorbeeld je Alpha Pro 8% · 10K toe met de regels van de challenge.' : 'Bijvoorbeeld "Goud NY-sweep · Q3 2025", zodat je backtests per strategie gegroepeerd blijven.') + '</span></div>';
    return html;
  }
  html += '<div class="card-list">' + accs.map((a) => {
    const st = accountStatus(a);
    return '<div class="li" style="min-height:60px"><button type="button" data-a="acc-pick" data-v="' + a.id + '" style="all:unset;cursor:pointer;flex:1;min-width:0;display:flex;flex-direction:column;gap:2px;padding:8px 0">' +
      '<span style="font-weight:600">' + (accId === a.id ? '<span class="dot" style="display:inline-block;margin-right:8px"></span>' : '') + esc(a.name) + '</span>' +
      '<span class="hint">' + [a.firm, st.trades.length + ' trades', st.balance != null ? fmtBal(st.balance) : null].filter(Boolean).map(esc).join(' · ') + '</span></button>' +
      '<span class="' + cls(st.money) + '" style="font-weight:600">' + fmtMoney(st.money) + '</span>' +
      '<button type="button" class="iconbtn" data-a="acc-edit" data-v="' + a.id + '" aria-label="' + esc(a.name) + ' bewerken" style="border:0">' + I.more + '</button></div>';
  }).join('') + '</div>';
  if (!sel && S.mode === 'live') html += '<span class="hint">Kies een account om de prop firm-bewaking te zien.</span>';
  return html;
}
function moreView() {
  const email = S.session && S.session.user ? S.session.user.email : '';
  return '<div class="card-list">' +
    '<div class="li"><span>Ingelogd als</span><span class="muted" style="text-align:right;overflow:hidden;text-overflow:ellipsis">' + esc(email) + '</span></div>' +
    '<div class="li"><span>Trades opgeslagen</span><span class="muted">' + S.trades.length + '</span></div>' +
  '</div>' +
  '<button class="btn" data-a="export">Exporteren als CSV (huidige filters)</button>' +
  '<button class="btn" data-a="reload">Gegevens verversen</button>' +
  '<button class="btn danger" data-a="logout">Uitloggen</button>' +
  '<span class="hint">Tip: tik in het notitieveld op het microfoontje van je toetsenbord om in te spreken.</span>';
}

/* ---------------- sheets ---------------- */
function optBtn(action, value, label, on, extra) {
  return '<button type="button" class="opt' + (on ? ' on' : '') + (extra ? ' ' + extra : '') + '" data-a="' + action + '" data-v="' + esc(value) + '" aria-pressed="' + !!on + '">' + label + '</button>';
}
function segMini(action, tf, field, cur) {
  const opts = [['bull', '▲', 'Bullish'], ['bear', '▼', 'Bearish'], ['50', '=', '50/50']];
  return '<div class="mini-seg">' + opts.map((o) => '<button type="button" class="ms ' + (o[0] === '50' ? 'fifty' : o[0]) + (cur === o[0] ? ' on' : '') + '" data-a="' + action + '" data-v="' + tf + '|' + field + '|' + o[0] + '" aria-label="' + TF_LABEL[tf] + ' ' + (field === 'liq' ? 'liquiditeit' : 'balans') + ' ' + o[2] + '" aria-pressed="' + (cur === o[0]) + '">' + o[1] + '</button>').join('') + '</div>';
}
function biasPill(v) {
  if (!v) return '<span class="bpill">–</span>';
  return '<span class="bpill ' + (v === '50' ? 'fifty' : v) + '">' + (v === 'bull' ? 'Bull' : v === 'bear' ? 'Bear' : '50/50') + '</span>';
}
function biasBanner(r) {
  const cls2 = r.state === 'aplus' ? 'good strong' : r.state === 'combo' ? 'good' : r.state === 'against' || r.state === 'none' ? 'bad' : 'neutral';
  const txt = r.state === 'aplus' ? 'A+ setup · alle timeframes ' + (r.dir === 'bull' ? 'bullish' : 'bearish')
    : r.state === 'combo' ? 'Geldige combinatie: ' + r.label
    : r.label;
  return '<div class="banner ' + cls2 + '">' + esc(txt) + '</div>';
}
function yesNo(action, cur, yesLabel, noLabel) {
  return '<div class="grid2">' + optBtn(action, 'yes', yesLabel || 'Ja', cur === true, cur === true ? 'win-on' : '') + optBtn(action, 'no', noLabel || 'Nee', cur === false, cur === false ? 'loss-on' : '') + '</div>';
}
function rrHintHtml() {
  const f = S.form; const rr = f ? plannedRR(f.entry, f.sl, f.tp) : null;
  return rr != null ? 'Geplande RR: <b style="color:var(--text)">' + rr.toFixed(2).replace('.', ',') + '</b>' : 'Vul entry, SL en TP in voor je RR.';
}
function section(title, sub) { return '<div class="sec-head"><span>' + title + '</span>' + (sub ? '<small>' + sub + '</small>' : '') + '</div>'; }
function formSheet() {
  const f = S.form;
  const p = f.plan;
  const accs = accountsOf(f.mode);
  const pairs = knownPairs();
  if (pairs.indexOf(f.pair) < 0) pairs.push(f.pair);
  const accOpts = '<option value="">Geen account</option>' + accs.map((a) => '<option value="' + a.id + '"' + (f.account_id === a.id ? ' selected' : '') + '>' + esc(a.name) + '</option>').join('');
  const outs = [['win', 'Winst', 'win-on'], ['loss', 'Verlies', 'loss-on'], ['be', 'Break-even', 'be-on']];
  const outCls = f.outcome === 'loss' ? 'loss' : f.outcome === 'win' ? 'win' : '';
  const sg = f.outcome === 'loss' ? '−' : f.outcome === 'win' ? '+' : '';
  const shots = f.shots.map((x) => '<div class="shot">' + (urlOf(x) ? '<img src="' + esc(urlOf(x)) + '" alt="Screenshot">' : '') + '<button type="button" class="x" data-a="f-rmshot" data-v="' + esc(x) + '" aria-label="Screenshot verwijderen">×</button></div>').join('') +
    f.newFiles.map((x, i) => '<div class="shot"><img src="' + x.url + '" alt="Nieuwe screenshot"><button type="button" class="x" data-a="f-rmnew" data-v="' + i + '" aria-label="Screenshot verwijderen">×</button></div>').join('');
  const chipList = (field, base) => { const all = knownTags(field, base); f[field].forEach((x) => { if (all.indexOf(x) < 0) all.push(x); }); return all; };
  const chipHtml = (field, base, action) => chipList(field, base).map((x) => '<button type="button" class="chip' + (f[field].indexOf(x) >= 0 ? ' on' : '') + '" data-a="' + action + '" data-v="' + esc(x) + '">' + esc(x) + '</button>').join('');
  // live preview-object voor automatische checks
  const pseudo = { id: f.id || '__new', mode: f.mode, account_id: f.account_id || null, pair: f.pair, direction: f.direction, opened_at: new Date(f.opened_at || Date.now()).toISOString(), plan: cleanPlan(p), mistakes: f.mistakes, result_r: null, result_money: null };
  const br = biasResult(pseudo.plan, f.direction);
  const autoTags = planTags(pseudo);
  const autoV = autoViolations(pseudo);
  const inLine = poiInLine(pseudo);

  const biasRows = TFS.map(([k, lab]) => {
    const x = (p.bias || {})[k] || {};
    return '<span class="tf">' + lab + '</span>' + segMini('f-bias', k, 'liq', x.liq) + segMini('f-bias', k, 'bal', x.bal) + biasPill(tfBias(x));
  }).join('');

  return '<div class="overlay" role="dialog" aria-modal="true" aria-label="' + (f.id ? 'Trade bewerken' : 'Nieuwe trade') + '"><div class="sheet">' +
    '<div class="sheet-head"><button type="button" class="iconbtn" data-a="close" aria-label="Sluiten">' + I.close + '</button>' +
      '<div class="sheet-title"><b>' + (f.id ? 'Trade bewerken' : 'Nieuwe trade') + '</b><span>' + (f.mode === 'live' ? 'Live trade' : 'Backtest') + '</span></div>' +
      '<span class="badge">' + f.mode.toUpperCase() + '</span></div>' +
    '<div class="sheet-body" data-keep="form">' +
      '<div class="field"><span class="lab">' + (f.mode === 'live' ? 'Account' : 'Backtest-set') + '</span><div class="select-wrap"><select class="select" data-f="account_id" style="min-height:48px;font-size:15px">' + accOpts + '</select></div></div>' +
      '<div class="field"><span class="lab">Pair</span><div class="grid4">' +
        pairs.map((x) => optBtn('f-pair', x, miniLogo(x) + esc(x), f.pair === x, 'tall')).join('') +
        '<button type="button" class="opt tall dashed" data-a="f-addpair" aria-label="Pair toevoegen" style="font-size:20px">+</button></div></div>' +
      '<div class="field"><span class="lab">Richting</span><div class="grid2">' +
        optBtn('f-dir', 'long', I.up + 'Long', f.direction === 'long', f.direction === 'long' ? 'win-on' : '') +
        optBtn('f-dir', 'short', I.down + 'Short', f.direction === 'short', f.direction === 'short' ? 'loss-on' : '') + '</div></div>' +
      '<div class="field"><span class="lab">Datum en tijd</span><div class="grid2">' +
        '<input class="input" type="datetime-local" data-f="opened_at" value="' + esc(f.opened_at) + '" aria-label="Datum en tijd" style="font-size:15px">' +
        '<div class="select-wrap"><select class="select" data-f="session" aria-label="Sessie" style="min-height:48px;font-size:15px">' + SESSIONS.map((x) => '<option' + (f.session === x ? ' selected' : '') + '>' + x + '</option>').join('') + '</select></div></div></div>' +

      section('1 · Analyse', 'Liquiditeit en balans per timeframe') +
      (f.biasFrom ? '<div class="row between hint"><span>Overgenomen van ' + esc(f.biasFrom) + '</span><button type="button" class="linkbtn" data-a="f-biasclear">Leegmaken</button></div>' : '') +
      '<div class="bias-grid"><span></span><span class="colh">Liquiditeit</span><span class="colh">Balans</span><span class="colh">Bias</span>' + biasRows + '</div>' +
      biasBanner(br) +

      section('2 · POI', 'Gebied tussen liquiditeit (X) en protected (P)') +
      '<div class="chips">' + TFS.map(([k]) => '<button type="button" class="chip' + (p.poi_tf === k ? ' on' : '') + '" data-a="f-plan" data-v="poi_tf|' + k + '">' + TF_LABEL[k] + '</button>').join('') + '</div>' +
      '<div class="grid2">' + optBtn('f-plan', 'poi_dir|bull', 'Bullish POI', p.poi_dir === 'bull', p.poi_dir === 'bull' ? 'win-on' : '') + optBtn('f-plan', 'poi_dir|bear', 'Bearish POI', p.poi_dir === 'bear', p.poi_dir === 'bear' ? 'loss-on' : '') + '</div>' +
      (inLine === false ? '<div class="banner bad">POI ligt tegen je trade-richting in</div>' : poiStrong(pseudo) ? '<div class="banner good">Sterke POI: Daily/4H in lijn met je bias</div>' : '') +
      '<div class="grid2"><label class="affix"><span>X liq.</span><input inputmode="decimal" data-pf="poi_x" value="' + esc(p.poi_x == null ? '' : p.poi_x) + '" aria-label="Prijs liquiditeit X" style="font-size:16px;font-weight:600"></label>' +
        '<label class="affix"><span>P prot.</span><input inputmode="decimal" data-pf="poi_p" value="' + esc(p.poi_p == null ? '' : p.poi_p) + '" aria-label="Prijs protected P" style="font-size:16px;font-weight:600"></label></div>' +

      section('3 · Entry', 'Balance shift in de POI') +
      '<div class="chips">' + BS_TFS.map((k) => '<button type="button" class="chip' + (p.bs_tf === k ? ' on' : '') + '" data-a="f-plan" data-v="bs_tf|' + k + '">' + k + ' BS</button>').join('') + '</div>' +
      '<div class="grid2">' + optBtn('f-plan', 'entry_type|direct', 'Direct op BS', p.entry_type === 'direct') + optBtn('f-plan', 'entry_type|retrace', 'Retrace + candle close', p.entry_type === 'retrace') + '</div>' +
      '<div class="grid3 price3">' +
        ['entry:Entry', 'sl:SL', 'tp:TP'].map((x) => { const [k, l] = x.split(':'); return '<label class="affix"><span>' + l + '</span><input inputmode="decimal" data-f="' + k + '" value="' + esc(f[k]) + '" aria-label="' + l + '" style="font-size:15px;font-weight:600"></label>'; }).join('') + '</div>' +
      '<span class="hint" id="rr-hint">' + rrHintHtml() + '</span>' +
      '<div class="field"><span class="lab">SL op protected?</span>' + yesNo('f-yn-sl_protected', p.sl_protected) + '</div>' +
      '<div class="field"><span class="lab">TP op liquiditeit?</span>' + yesNo('f-yn-tp_liquidity', p.tp_liquidity) + '</div>' +
      '<div class="field"><span class="lab">Risico</span><div class="grid3">' + RISKS.map((r) => optBtn('f-risk', String(r), String(r).replace('.', ',') + '%', Number(p.risk_pct) === r)).join('') + '</div></div>' +

      section('4 · Resultaat', '') +
      '<div class="grid3">' + outs.map((o) => optBtn('f-out', o[0], o[1], f.outcome === o[0], f.outcome === o[0] ? o[2] : '')).join('') + '</div>' +
        (f.outcome && f.outcome !== 'be' ? '<div class="grid2">' +
          '<label class="affix"><span>' + sg + 'R</span><input inputmode="decimal" data-f="r" value="' + esc(f.r) + '" placeholder="2,1" aria-label="Resultaat in R" style="color:var(--' + outCls + ')"></label>' +
          '<label class="affix"><span>' + sg + '$</span><input inputmode="decimal" data-f="money" value="' + esc(f.money) + '" placeholder="208" aria-label="Resultaat in dollar" style="color:var(--' + outCls + ')"></label></div>' : '') +
        (!f.outcome ? '<span class="hint">Nog open? Laat leeg en vul het later in.</span>' : '') +
      '<div class="field"><span class="lab">Management</span><div class="grid3">' +
        optBtn('f-plan', 'mgmt|be', 'BE', p.mgmt === 'be') + optBtn('f-plan', 'mgmt|partial', 'Partials', p.mgmt === 'partial') + optBtn('f-plan', 'mgmt|run', 'Laten lopen', p.mgmt === 'run') + '</div>' +
        (p.mgmt === 'partial' || p.mgmt === 'be' ? '<label class="affix"><span>' + (p.mgmt === 'be' ? 'BE bij RR' : 'Partial bij RR') + '</span><input inputmode="decimal" data-pf="partial_rr" value="' + esc(p.partial_rr == null ? '' : p.partial_rr) + '" placeholder="0,75" style="font-size:16px;font-weight:600"></label>' : '') + '</div>' +
      '<div class="field"><span class="lab">SL verplaatst?</span>' + yesNo('f-yn-sl_moved', p.sl_moved) + '</div>' +
      (f.mode === 'live' ? '<div class="field"><span class="lab">Telefoon/laptop dicht tijdens de trade?</span>' + yesNo('f-yn-phone_closed', p.phone_closed) + '</div>' : '') +

      section('5 · Journal', '') +
      '<div class="field"><span class="lab">Screenshots</span><div class="shots">' + shots +
        '<label class="shot-add">' + I.camera + 'Foto, camera of bestand<input type="file" accept="image/*" multiple data-file="1" aria-label="Screenshots toevoegen"></label></div></div>' +
      '<div class="field"><span class="lab">Notitie</span><textarea class="textarea" data-f="notes" rows="4" placeholder="Je verhaal: wat zag je, waarom deze trade? Tik op de microfoon van je toetsenbord om in te spreken.">' + esc(f.notes) + '</textarea></div>' +
      '<div class="field"><span class="lab">Eigen observatie</span><textarea class="textarea" data-pf="observation" rows="2" placeholder="Iets wat buiten je plan valt en je wilt onthouden of testen" style="min-height:80px">' + esc(p.observation || '') + '</textarea></div>' +
      '<div class="field"><span class="lab">Setups</span>' +
        (autoTags.length ? '<div class="chips">' + autoTags.map((x) => '<span class="chip auto">' + esc(x) + '</span>').join('') + '</div><span class="hint">Automatisch uit je plan-check</span>' : '') +
        '<div class="chips">' + chipHtml('setups', SETUPS, 'f-setup') + '<button type="button" class="chip add" data-a="f-addsetup">+ Eigen</button></div></div>' +
      '<div class="field"><span class="lab">Emotie</span><div class="chips">' + EMOTIONS.map((e) => '<button type="button" class="chip' + (f.emotion === e ? ' on' : '') + '" data-a="f-emo" data-v="' + e + '">' + e + '</button>').join('') + '</div></div>' +
      '<div class="field"><span class="lab">Fouten</span>' +
        (autoV.length ? '<div class="chips">' + autoV.map((x) => '<span class="chip auto bad">' + esc(x) + '</span>').join('') + '</div><span class="hint">Automatisch gezien op basis van je plan</span>' : '') +
        '<div class="chips">' + chipHtml('mistakes', MISTAKES, 'f-mistake') + '<button type="button" class="chip add" data-a="f-addmistake">+ Eigen</button></div></div>' +
    '</div>' +
    '<div class="sheet-foot"><button type="button" class="btn primary block" data-a="save"' + (S.busy ? ' disabled' : '') + '>' + (S.busy ? 'Opslaan…' : (f.id ? 'Wijzigingen opslaan' : 'Trade opslaan')) + '</button></div>' +
  '</div></div>';
}
function planCard(t) {
  const p = planOf(t);
  const pc = planChecks(t);
  const br = biasResult(p, t.direction);
  const hasBias = br.state !== 'empty';
  if (!pc.total && !hasBias && !p.poi_tf && !p.bs_tf) return '';
  const rr = plannedRR(t.entry_price, t.stop_loss, t.take_profit);
  const rows = [];
  if (p.poi_tf || p.poi_dir) rows.push(['POI', [p.poi_tf ? TF_LABEL[p.poi_tf] : null, p.poi_dir ? (p.poi_dir === 'bull' ? 'bullish' : 'bearish') : null].filter(Boolean).join(' · ') + (poiStrong(t) ? ' · sterk' : '')]);
  if (p.poi_x != null || p.poi_p != null) rows.push(['X / P', (p.poi_x != null ? String(p.poi_x).replace('.', ',') : '–') + ' / ' + (p.poi_p != null ? String(p.poi_p).replace('.', ',') : '–')]);
  if (p.bs_tf || p.entry_type) rows.push(['Entry', [p.bs_tf ? p.bs_tf + ' BS' : null, p.entry_type === 'direct' ? 'direct op BS' : p.entry_type === 'retrace' ? 'retrace + candle close' : null].filter(Boolean).join(' · ')]);
  if (rr != null) rows.push(['Geplande RR', rr.toFixed(2).replace('.', ',')]);
  if (p.risk_pct != null) rows.push(['Risico', String(p.risk_pct).replace('.', ',') + '%']);
  if (p.mgmt) rows.push(['Management', (p.mgmt === 'be' ? 'BE' : p.mgmt === 'partial' ? 'Partials' : 'Laten lopen') + (p.partial_rr != null ? ' bij ' + String(p.partial_rr).replace('.', ',') + 'R' : '')]);
  const biasTbl = hasBias ? '<div class="bias-mini">' + TFS.map(([k, lab]) => '<div><span>' + lab + '</span>' + biasPill(tfBias((p.bias || {})[k])) + '</div>').join('') + '</div>' + biasBanner(br) : '';
  return '<div class="card" style="gap:12px"><div class="row between"><h3>Plan-check</h3>' + (pc.total ? '<span class="score ' + (pc.passed === pc.total ? 'win' : pc.passed / pc.total >= 0.7 ? '' : 'loss') + '">' + pc.passed + '/' + pc.total + '</span>' : '') + '</div>' +
    biasTbl +
    (rows.length ? '<div class="kv">' + rows.map((r) => '<span class="muted">' + r[0] + '</span><span>' + esc(r[1]) + '</span>').join('') + '</div>' : '') +
    (pc.total ? '<div class="checks">' + pc.checks.map((c) => '<div class="' + (c[1] ? 'ok' : 'no') + '"><span>' + (c[1] ? '✓' : '✕') + '</span>' + esc(c[0]) + '</div>').join('') + '</div>' : '') +
  '</div>';
}
function detailSheet() {
  const t = S.trades.find((x) => x.id === S.detail);
  if (!t) return '';
  const d = new Date(t.opened_at);
  const ref = resultOf(t);
  const acc = accById(t.account_id);
  const prices = [['Entry', t.entry_price], ['Stop loss', t.stop_loss], ['Take profit', t.take_profit], ['Exit', t.exit_price]].filter((p) => p[1] != null);
  const tagRow = (arr) => '<div class="row wrap" style="gap:6px">' + arr.map((s) => '<span class="tag" style="font-size:12px;padding:4px 8px">' + esc(s) + '</span>').join('') + '</div>';
  return '<div class="overlay" role="dialog" aria-modal="true" aria-label="Trade ' + esc(t.pair) + '"><div class="sheet">' +
    '<div class="sheet-head"><button type="button" class="iconbtn" data-a="close" aria-label="Terug">' + I.back + '</button>' +
      '<div class="sheet-title"><b>' + esc(t.pair) + ' · ' + t.direction.toUpperCase() + '</b><span>' + esc(cap(clean(dfFull.format(d)))) + '</span></div>' +
      '<span class="badge" style="' + (t.mode === 'backtest' ? 'color:var(--backtest);background:rgba(167,139,250,0.14)' : 'color:var(--live);background:rgba(79,140,255,0.14)') + '">' + t.mode.toUpperCase() + '</span></div>' +
    '<div class="sheet-body">' +
      '<div class="row" style="gap:14px">' + assetLogo(t.pair) + '<div class="grow"><div style="font-size:20px;font-weight:700">' + esc(t.pair) + ' <span class="dir ' + t.direction + '" style="vertical-align:middle">' + t.direction.toUpperCase() + '</span></div><div class="hint">' + esc([acc ? acc.name : null, t.session, t.timeframe].filter(Boolean).join(' · ')) + '</div></div>' +
        '<div style="text-align:right"><div class="' + cls(ref) + '" style="font-size:24px;font-weight:700">' + (t.result_r != null ? fmtR(Number(t.result_r)) : ref == null ? 'Open' : '') + '</div><div class="' + cls(ref) + '">' + (t.result_money != null ? fmtMoney(Number(t.result_money)) : '') + '</div></div></div>' +
      (prices.length ? '<div class="card-list">' + prices.map((p) => '<div class="li"><span class="muted">' + p[0] + '</span><span>' + esc(String(p[1]).replace('.', ',')) + '</span></div>').join('') + '</div>' : '') +
      planCard(t) +
      ((t.screenshots || []).length ? '<div class="field"><span class="lab">Screenshots</span>' + t.screenshots.map((p) => urlOf(p) ? '<button type="button" class="shot-big" data-a="lightbox" data-v="' + esc(p) + '" aria-label="Screenshot vergroten"><img src="' + esc(urlOf(p)) + '" alt="Screenshot van de trade"></button>' : '<div class="shot-big" style="height:160px;display:flex;align-items:center;justify-content:center"><div class="spinner"></div></div>').join('') + '</div>' : '') +
      (t.notes ? '<div class="field"><span class="lab">Notitie</span><div class="card" style="white-space:pre-wrap;font-size:15px;line-height:1.5">' + esc(t.notes) + '</div></div>' : '') +
      (planOf(t).observation ? '<div class="field"><span class="lab">Eigen observatie</span><div class="card" style="white-space:pre-wrap;font-size:15px;line-height:1.5">' + esc(planOf(t).observation) + '</div></div>' : '') +
      (planTags(t).concat(t.setups || []).length ? '<div class="field"><span class="lab">Setups</span>' + tagRow(planTags(t).concat(t.setups || [])) + '</div>' : '') +
      (t.emotion ? '<div class="field"><span class="lab">Emotie</span>' + tagRow([t.emotion]) + '</div>' : '') +
      (allViolations(t).length ? '<div class="field"><span class="lab">Fouten</span>' + tagRow(allViolations(t)) + '</div>' : '') +
    '</div>' +
    '<div class="sheet-foot"><button type="button" class="btn danger" data-a="del" data-v="' + t.id + '" style="height:54px;border-radius:14px">Verwijderen</button><button type="button" class="btn primary block" data-a="edit" data-v="' + t.id + '" style="flex:1">Bewerken</button></div>' +
  '</div></div>';
}
function accSheet() {
  const f = S.accForm;
  const inp = (k, label, ph, mode) => '<label class="field"><span class="lab">' + label + '</span><input class="input" ' + (mode ? 'inputmode="' + mode + '" ' : '') + 'data-af="' + k + '" value="' + esc(f[k]) + '" placeholder="' + esc(ph) + '"></label>';
  return '<div class="overlay" role="dialog" aria-modal="true" aria-label="Account"><div class="sheet">' +
    '<div class="sheet-head"><button type="button" class="iconbtn" data-a="acc-close" aria-label="Sluiten">' + I.close + '</button><div class="sheet-title"><b>' + (f.id ? 'Account bewerken' : 'Nieuw account') + '</b><span>' + (f.mode === 'live' ? 'Live / prop firm' : 'Backtest-set') + '</span></div><span style="width:44px"></span></div>' +
    '<div class="sheet-body">' +
      '<div class="field"><span class="lab">Soort</span><div class="grid2">' + optBtn('af-mode', 'live', 'Live', f.mode === 'live') + optBtn('af-mode', 'backtest', 'Backtest', f.mode === 'backtest') + '</div></div>' +
      inp('name', 'Naam', f.mode === 'live' ? 'Alpha Pro 8% · 10K · Fase 1' : 'Goud NY-sweep · Q3 2025') +
      (f.mode === 'live' ? '<div class="field"><span class="lab">Type account</span><div class="grid3">' + optBtn('af-kind', 'challenge', 'Challenge', f.kind === 'challenge') + optBtn('af-kind', 'funded', 'Funded', f.kind === 'funded') + optBtn('af-kind', 'live', 'Eigen live', f.kind === 'live') + '</div><span class="hint">Max risico per trade: 2% bij een challenge, anders 1%.</span></div>' +
        inp('firm', 'Prop firm', 'Alpha Capital Group') +
        inp('starting_balance', 'Startbalans ($)', '10000', 'decimal') +
        '<div class="grid2">' + inp('profit_target_pct', 'Winstdoel (%)', '8', 'decimal') + inp('daily_loss_pct', 'Max dagverlies (%)', '4', 'decimal') + '</div>' +
        inp('max_drawdown_pct', 'Max drawdown (%)', '8', 'decimal') +
        '<div class="field"><span class="lab">Eigen dagstop</span><div class="grid2">' +
          '<label class="affix"><input inputmode="numeric" data-af="own_daily_stop_losses" value="' + esc(f.own_daily_stop_losses) + '" placeholder="2" style="font-size:16px"><span>verliezers</span></label>' +
          '<label class="affix"><input inputmode="decimal" data-af="own_daily_stop_pct" value="' + esc(f.own_daily_stop_pct) + '" placeholder="2" style="font-size:16px"><span>% per dag</span></label></div>' +
          '<span class="hint">Je eigen grens, strenger dan die van de prop firm. Je krijgt een waarschuwing als je dichtbij komt.</span></div>'
        : '<span class="hint">Groepeer je backtests per strategie of periode, zodat je ze kunt vergelijken.</span>') +
    '</div>' +
    '<div class="sheet-foot">' + (f.id ? '<button type="button" class="btn danger" data-a="acc-del" data-v="' + f.id + '" style="height:54px;border-radius:14px">Verwijderen</button>' : '') +
      '<button type="button" class="btn primary block" data-a="acc-save" style="flex:1"' + (S.busy ? ' disabled' : '') + '>' + (S.busy ? 'Opslaan…' : 'Opslaan') + '</button></div>' +
  '</div></div>';
}
function loginHtml() {
  return '<div class="login"><form data-form="login">' +
    '<span class="brand-mark" style="width:48px;height:48px;border-radius:12px">' + I.mark + '</span>' +
    '<h1>Trading Journal</h1><span class="muted">Log in om je trades te zien.</span>' +
    '<label class="field"><span class="lab">E-mail</span><input class="input" type="email" name="email" autocomplete="username" required></label>' +
    '<label class="field"><span class="lab">Wachtwoord</span><input class="input" type="password" name="password" autocomplete="current-password" required></label>' +
    (S.loginErr ? '<span class="err">' + esc(S.loginErr) + '</span>' : '') +
    '<button class="btn primary block" type="submit"' + (S.busy ? ' disabled' : '') + '>' + (S.busy ? 'Bezig…' : 'Inloggen') + '</button>' +
  '</form></div>';
}

/* ---------------- render ---------------- */
function render() {
  document.body.className = 'mode-' + S.mode;
  const keep = {};
  document.querySelectorAll('[data-keep]').forEach((el) => { keep[el.getAttribute('data-keep')] = el.scrollTop; });
  const active = document.activeElement;
  const activeKey = active && (active.getAttribute('data-f') || active.getAttribute('data-af') || active.getAttribute('data-rf') || active.getAttribute('data-pf'));
  let html;
  if (!S.ready) html = '<div class="login"><div class="spinner"></div></div>';
  else if (!S.session) html = loginHtml();
  else {
    html = shellHtml();
    if (S.form) html += formSheet();
    else if (S.detail) html += detailSheet();
    if (S.accForm) html += accSheet();
    if (S.lightbox) html += '<div class="lightbox" data-a="lbclose"><img src="' + esc(urlOf(S.lightbox)) + '" alt="Screenshot"><button type="button" class="iconbtn" data-a="lbclose" aria-label="Sluiten">' + I.close + '</button></div>';
  }
  if (S.toast) html += '<div class="toast" role="status">' + esc(S.toast) + '</div>';
  $app.innerHTML = html;
  document.documentElement.style.overflow = (S.form || S.detail || S.accForm || S.lightbox) ? 'hidden' : '';
  document.querySelectorAll('[data-keep]').forEach((el) => { const k = el.getAttribute('data-keep'); if (keep[k]) el.scrollTop = keep[k]; });
  if (activeKey) {
    const el = document.querySelector('[data-f="' + activeKey + '"],[data-af="' + activeKey + '"],[data-rf="' + activeKey + '"],[data-pf="' + activeKey + '"]');
    if (el && el.tagName !== 'SELECT') { el.focus({ preventScroll: true }); }
  }
}

/* ---------------- events ---------------- */
function addTag(field) {
  const v = prompt(field === 'setups' ? 'Naam van de setup' : 'Omschrijf de fout');
  if (!v || !v.trim()) return;
  const x = v.trim();
  if (S.form[field].indexOf(x) < 0) S.form[field].push(x);
  render();
}
function toggleIn(arr, v) { const i = arr.indexOf(v); if (i >= 0) arr.splice(i, 1); else arr.push(v); }

document.addEventListener('click', async (e) => {
  const el = e.target.closest('[data-a]');
  if (!el) return;
  const a = el.getAttribute('data-a');
  const v = el.getAttribute('data-v');
  const f = S.form;
  switch (a) {
    case 'mode': S.mode = v; S.pair = 'all'; S.rv = null; savePrefs(); render(); break;
    case 'view': S.view = v; render(); window.scrollTo(0, 0); break;
    case 'period': S.period = v; savePrefs(); render(); break;
    case 'pair': S.pair = v; render(); break;
    case 'new': openNew(); break;
    case 'open': {
      S.detail = v; render();
      const t = S.trades.find((x) => x.id === v);
      if (t && (t.screenshots || []).length) ensureUrls(t.screenshots);
      break;
    }
    case 'close': if (S.form) closeForm(); else { S.detail = null; render(); } break;
    case 'edit': { const t = S.trades.find((x) => x.id === v); if (t) openEdit(t); break; }
    case 'del': deleteTrade(v); break;
    case 'save': saveForm(); break;
    case 'lightbox': S.lightbox = v; render(); break;
    case 'lbclose': S.lightbox = null; render(); break;
    case 'f-pair': f.pair = v; if (!f.id && (f.biasFrom || !Object.keys(f.plan.bias || {}).length)) applyPrevAnalysis(); render(); break;
    case 'f-bias': {
      const [tf, field, val] = v.split('|');
      f.plan.bias = f.plan.bias || {};
      const cur = f.plan.bias[tf] || {};
      cur[field] = cur[field] === val ? null : val;
      f.plan.bias[tf] = cur; f.biasFrom = null; render(); break;
    }
    case 'f-biasclear': f.plan.bias = {}; f.biasFrom = null; render(); break;
    case 'f-plan': { const [k, val] = v.split('|'); f.plan[k] = f.plan[k] === val ? null : val; render(); break; }
    case 'f-risk': { const n = Number(v); f.plan.risk_pct = Number(f.plan.risk_pct) === n ? null : n; render(); break; }
    case 'f-addpair': {
      const p = prompt('Welk pair? Bijvoorbeeld USDJPY, XAGUSD of NAS100');
      if (p && p.trim()) { f.pair = p.trim().toUpperCase().replace(/[^A-Z0-9]/g, ''); render(); }
      break;
    }
    case 'f-dir': f.direction = v; render(); break;
    case 'f-tf': f.timeframe = f.timeframe === v ? '' : v; render(); break;
    case 'f-out': f.outcome = f.outcome === v ? null : v; render(); break;
    case 'f-more': f.more = !f.more; render(); break;
    default:
      if (a.indexOf('f-yn-') === 0 && f) { const k = a.slice(5); const val = v === 'yes'; f.plan[k] = f.plan[k] === val ? null : val; render(); }
      break;
    case 'f-setup': toggleIn(f.setups, v); render(); break;
    case 'f-mistake': toggleIn(f.mistakes, v); render(); break;
    case 'f-emo': f.emotion = f.emotion === v ? '' : v; render(); break;
    case 'f-addsetup': addTag('setups'); break;
    case 'f-addmistake': addTag('mistakes'); break;
    case 'f-rmshot': f.shots = f.shots.filter((p) => p !== v); f.removed.push(v); render(); break;
    case 'f-rmnew': { const i = Number(v); URL.revokeObjectURL(f.newFiles[i].url); f.newFiles.splice(i, 1); render(); break; }
    case 'acc-new': openAccForm(null); break;
    case 'acc-edit': openAccForm(accById(v)); break;
    case 'acc-pick': S.acc[S.mode] = S.acc[S.mode] === v ? 'all' : v; savePrefs(); render(); break;
    case 'acc-close': S.accForm = null; render(); break;
    case 'acc-save': saveAcc(); break;
    case 'acc-del': deleteAcc(v); break;
    case 'af-mode': S.accForm.mode = v; render(); break;
    case 'af-kind': S.accForm.kind = S.accForm.kind === v ? '' : v; render(); break;
    case 'reload': loadAll(); break;
    case 'stats-tab': S.statsTab = v; ls.set('statsTab', v); render(); break;
    case 'wk-prev': S.weekOffset--; render(); break;
    case 'wk-next': if (S.weekOffset < 0) { S.weekOffset++; render(); } break;
    case 'wk-now': S.weekOffset = 0; render(); break;
    case 'rv-disc': if (S.rv) { const n = Number(v); S.rv.discipline = S.rv.discipline === n ? null : n; S.rv.dirty = true; render(); } break;
    case 'rv-save': saveReview(); break;
    case 'export': exportCsv(); break;
    case 'logout': if (confirm('Uitloggen?')) { await sb.auth.signOut(); } break;
  }
});
document.addEventListener('input', (e) => {
  const t = e.target;
  if (t.hasAttribute('data-f') && S.form) {
    const k = t.getAttribute('data-f');
    S.form[k] = t.value;
    if (k === 'entry' || k === 'sl' || k === 'tp') { const el = document.getElementById('rr-hint'); if (el) el.innerHTML = rrHintHtml(); }
  }
  else if (t.hasAttribute('data-pf') && S.form) S.form.plan[t.getAttribute('data-pf')] = t.value;
  else if (t.hasAttribute('data-af') && S.accForm) S.accForm[t.getAttribute('data-af')] = t.value;
  else if (t.hasAttribute('data-rf') && S.rv) { S.rv[t.getAttribute('data-rf')] = t.value; S.rv.dirty = true; }
});
document.addEventListener('change', (e) => {
  const t = e.target;
  if (t.getAttribute('data-filter') === 'acc') { S.acc[S.mode] = t.value; savePrefs(); render(); return; }
  if (t.hasAttribute('data-file') && S.form) {
    Array.from(t.files || []).forEach((file) => S.form.newFiles.push({ file, url: URL.createObjectURL(file) }));
    render(); return;
  }
  if (t.hasAttribute('data-f') && S.form) {
    const k = t.getAttribute('data-f');
    S.form[k] = t.value;
    if (k === 'session') S.form.sessionManual = true;
    if (k === 'opened_at' && t.value) { if (!S.form.sessionManual) S.form.session = sessionFor(new Date(t.value)); if (!S.form.id && (S.form.biasFrom || !Object.keys(S.form.plan.bias || {}).length)) applyPrevAnalysis(); render(); }
  }
});
document.addEventListener('submit', async (e) => {
  const form = e.target;
  if (form.getAttribute('data-form') !== 'login') return;
  e.preventDefault();
  S.busy = true; S.loginErr = null; render();
  const fd = new FormData(form);
  const { error } = await sb.auth.signInWithPassword({ email: String(fd.get('email')).trim(), password: String(fd.get('password')) });
  S.busy = false;
  if (error) { S.loginErr = /invalid/i.test(error.message) ? 'E-mail of wachtwoord klopt niet.' : error.message; render(); }
});
document.addEventListener('keydown', (e) => {
  if (e.key !== 'Escape') return;
  if (S.lightbox) S.lightbox = null;
  else if (S.accForm) S.accForm = null;
  else if (S.form) { closeForm(); return; }
  else if (S.detail) S.detail = null;
  else return;
  render();
});

function exportCsv() {
  const list = filteredTrades();
  const head = ['datum', 'modus', 'account', 'pair', 'richting', 'sessie', 'timeframe', 'resultaat_r', 'resultaat_dollar', 'entry', 'stop_loss', 'take_profit', 'exit', 'setups', 'emotie', 'fouten', 'notitie', 'bias', 'bias_M', 'bias_W', 'bias_D', 'bias_4H', 'bias_1H', 'poi_tf', 'poi_richting', 'bs_tf', 'entry_type', 'risico_pct', 'management', 'plan_score', 'observatie'];
  const q = (v) => { const s = v == null ? '' : String(v); return /[";\n]/.test(s) ? '"' + s.replace(/"/g, '""') + '"' : s; };
  const rows = list.map((t) => [toLocalInput(new Date(t.opened_at)).replace('T', ' '), t.mode, (accById(t.account_id) || {}).name, t.pair, t.direction, t.session, t.timeframe,
    t.result_r == null ? '' : String(t.result_r).replace('.', ','), t.result_money == null ? '' : String(t.result_money).replace('.', ','),
    t.entry_price, t.stop_loss, t.take_profit, t.exit_price, planTags(t).concat(t.setups || []).join(' | '), t.emotion, allViolations(t).join(' | '), t.notes,
    (function () { const r = biasResult(planOf(t), t.direction); return r.state === 'empty' ? '' : r.label; })()].concat(TFS.map(([k]) => tfBias((planOf(t).bias || {})[k]) || ''))
    .concat([planOf(t).poi_tf ? TF_LABEL[planOf(t).poi_tf] : '', planOf(t).poi_dir || '', planOf(t).bs_tf || '', planOf(t).entry_type || '', planOf(t).risk_pct == null ? '' : String(planOf(t).risk_pct).replace('.', ','), planOf(t).mgmt || '',
      (function () { const c = planChecks(t); return c.total ? c.passed + '/' + c.total : ''; })(), planOf(t).observation || '']).map(q).join(';'));
  const blob = new Blob(['﻿' + [head.join(';')].concat(rows).join('\n')], { type: 'text/csv;charset=utf-8' });
  const a = document.createElement('a');
  a.href = URL.createObjectURL(blob);
  a.download = 'trading-journal-' + dayKey(new Date()) + '.csv';
  document.body.appendChild(a); a.click(); a.remove();
  setTimeout(() => URL.revokeObjectURL(a.href), 2000);
}

/* ---------------- boot ---------------- */
sb.auth.onAuthStateChange((event, session) => {
  const was = !!S.session;
  S.session = session;
  S.ready = true;
  if (session && (!was || !S.loaded) && !S.loading) setTimeout(loadAll, 0);
  if (!session) { S.accounts = []; S.trades = []; S.loaded = false; S.form = null; S.detail = null; S.accForm = null; }
  render();
});
document.addEventListener('visibilitychange', () => { if (document.visibilityState === 'visible' && S.session && S.loaded && !S.form && !S.accForm && !(S.rv && S.rv.dirty)) loadAll(); });
if ('serviceWorker' in navigator) window.addEventListener('load', () => navigator.serviceWorker.register('sw.js').catch(() => {}));
render();
