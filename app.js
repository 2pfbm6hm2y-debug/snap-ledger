(() => {
'use strict';
const APP_VERSION = '2.5.0';
/* ---------- helpers ---------- */
const $ = s => document.querySelector(s);
const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const newId = () => Math.random().toString(36).slice(2, 9) + Date.now().toString(36).slice(-4);
const pad = n => String(n).padStart(2, '0');
const isoOf = d => d.getFullYear() + '-' + pad(d.getMonth() + 1) + '-' + pad(d.getDate());
const todayISO = () => isoOf(new Date());
const ymOf = iso => iso.slice(0, 7);
const addMonths = (ym, k) => { let [y, m] = ym.split('-').map(Number); m += k; while (m > 12) { m -= 12; y++; } while (m < 1) { m += 12; y--; } return y + '-' + pad(m); };
const monthLabel = ym => new Date(ym + '-01T00:00:00').toLocaleDateString('en-SG', { month: 'long', year: 'numeric' });
const monthShort = ym => new Date(ym + '-01T00:00:00').toLocaleDateString('en-SG', { month: 'short' });
const daysIn = ym => { const [y, m] = ym.split('-').map(Number); return new Date(y, m, 0).getDate(); };
const dayLabel = iso => new Date(iso + 'T00:00:00').toLocaleDateString('en-SG', { weekday: 'short', day: 'numeric', month: 'short' });
const round2 = n => Math.round(n * 100) / 100;
const parseAmt = v => { const n = parseFloat(String(v).replace(/[^0-9.\-]/g, '')); return isFinite(n) ? n : NaN; };
// A sum typed into the Amount box, like 12.50+8×2. Multiply and divide go first, and an operator left at
// the end is ignored. Returns null when it's just a number, and NaN when it doesn't work out.
function calcSum(v) {
  const x = String(v).replace(/[−–]/g, '-').replace(/[×xX]/g, '*').replace(/÷/g, '/').replace(/[^0-9.+\-*/]/g, '');
  const m = x.match(/^(-?[0-9.]+)([+\-*/].*)$/); if (!m) return null;
  const sum = [parseFloat(m[1])], rest = m[2].replace(/[+\-*/]$/, '').match(/[+\-*/]|[^+\-*/]+/g) || [];
  if (rest.length % 2) return NaN;
  for (let i = 0; i < rest.length; i += 2) {
    const op = rest[i], n = parseFloat(rest[i + 1]), k = sum.length - 1;
    if (op === '+') sum.push(n); else if (op === '-') sum.push(-n); else if (op === '*') sum[k] *= n; else sum[k] /= n;
  }
  const r = sum.reduce((a, b) => a + b, 0);
  return isFinite(r) ? Math.round(+(r * 100).toFixed(4)) / 100 : NaN;
}
const calcAmt = v => { const r = calcSum(v); return r === null ? parseAmt(v) : r; };
const clone = o => JSON.parse(JSON.stringify(o));
const lsGet = k => { try { return localStorage.getItem(k); } catch (e) { return null; } };
const lsSet = (k, v) => { try { localStorage.setItem(k, v); } catch (e) {} };

const ICON = {
  ledger: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round"><path d="M8 6h12M8 12h12M8 18h12"/><circle cx="4" cy="6" r=".6" fill="currentColor"/><circle cx="4" cy="12" r=".6" fill="currentColor"/><circle cx="4" cy="18" r=".6" fill="currentColor"/></svg>',
  stats: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round"><path d="M4 20h16"/><path d="M7 16v-5M12 16V6M17 16v-8"/></svg>',
  scan: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M4 8V5a1 1 0 0 1 1-1h3M16 4h3a1 1 0 0 1 1 1v3M20 16v3a1 1 0 0 1-1 1h-3M8 20H5a1 1 0 0 1-1-1v-3"/><path d="M8 9h8M8 12h8M8 15h5"/></svg>',
  budget: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round"><path d="M4 15a8 8 0 1 1 16 0"/><path d="M12 15l4-5"/><path d="M4 19h16"/></svg>',
  cards: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linejoin="round"><rect x="3" y="5.5" width="18" height="13" rx="2.5"/><path d="M3 10h18M7 15h4"/></svg>',
  gear: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="3"/><path d="M19.4 15a1.7 1.7 0 0 0 .3 1.8l.1.1a2 2 0 1 1-2.8 2.8l-.1-.1a1.7 1.7 0 0 0-1.8-.3 1.7 1.7 0 0 0-1 1.5V21a2 2 0 1 1-4 0v-.1a1.7 1.7 0 0 0-1.1-1.5 1.7 1.7 0 0 0-1.8.3l-.1.1a2 2 0 1 1-2.8-2.8l.1-.1a1.7 1.7 0 0 0 .3-1.8 1.7 1.7 0 0 0-1.5-1H3a2 2 0 1 1 0-4h.1a1.7 1.7 0 0 0 1.5-1.1 1.7 1.7 0 0 0-.3-1.8l-.1-.1a2 2 0 1 1 2.8-2.8l.1.1a1.7 1.7 0 0 0 1.8.3H9a1.7 1.7 0 0 0 1-1.5V3a2 2 0 1 1 4 0v.1a1.7 1.7 0 0 0 1 1.5 1.7 1.7 0 0 0 1.8-.3l.1-.1a2 2 0 1 1 2.8 2.8l-.1.1a1.7 1.7 0 0 0-.3 1.8V9a1.7 1.7 0 0 0 1.5 1H21a2 2 0 1 1 0 4h-.1a1.7 1.7 0 0 0-1.5 1z"/></svg>',
  prev: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M15 6l-6 6 6 6"/></svg>',
  next: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M9 6l6 6-6 6"/></svg>',
  upload: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round"><rect x="3" y="3" width="18" height="18" rx="3"/><circle cx="9" cy="9" r="1.8"/><path d="M21 15l-5-5L5 21"/></svg>',
  ok: '<svg viewBox="0 0 12 12" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M2.5 6.2l2.3 2.3 4.7-5"/></svg>',
  warn: '<svg viewBox="0 0 12 12" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><path d="M6 2.5v4.2"/><circle cx="6" cy="9.3" r=".5" fill="currentColor"/></svg>',
  wallet: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M4 8.5V7a2 2 0 0 1 2-2h11v3.5"/><rect x="4" y="8.5" width="16" height="10.5" rx="2.5"/><path d="M15.5 13.75h2"/></svg>',
  up: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M6 15l6-6 6 6"/></svg>',
  down: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M6 9l6 6 6-6"/></svg>',
  edit: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M4 20h4L18.6 9.4a2.1 2.1 0 0 0-3-3L5 17v3z"/><path d="M13.6 8.4l3 3"/></svg>',
  over: '<svg viewBox="0 0 12 12" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><path d="M3 3l6 6M9 3l-6 6"/></svg>'
};

/* ---------- defaults & demo ---------- */
const DEFAULT_CATS = [
  ['food', 'Food & Drinks', 'exp'], ['groceries', 'Groceries', 'exp'], ['transport', 'Transport', 'exp'], ['shopping', 'Shopping', 'exp'],
  ['bills', 'Bills & Utilities', 'exp'], ['home', 'Rent & Home', 'exp'], ['health', 'Health', 'exp'], ['fun', 'Entertainment', 'exp'],
  ['travel', 'Travel', 'exp'], ['subs', 'Subscriptions', 'exp'], ['edu', 'Education', 'exp'], ['gifts', 'Gifts & Giving', 'exp'],
  ['care', 'Personal Care', 'exp'], ['fees', 'Fees & Interest', 'exp'], ['other', 'Other', 'exp'], ['special', 'Others', 'sp'],
  ['salary', 'Salary', 'inc'], ['cashback', 'Cashback & Rewards', 'inc'], ['otherinc', 'Other income', 'inc']
].map(([id, name, type]) => ({ id, name, type, budget: null }));

function defaultSettings(lvl) {
  return { v: 3, cur: 'S$', accounts: [], categories: clone(DEFAULT_CATS), rules: {}, level: lvl || 'budget' };
}
// How deep the app goes. track: where money goes. budget: plus monthly budgets and a daily amount.
// plan: plus savings target, balances, transfers and paybacks. Ledgers from before levels get plan.
const LEVELS = ['track', 'budget', 'plan'];
const LEVEL_INFO = {
  track: { name: 'Track spending', desc: 'See where your money goes. Payments come in from your bank emails or a screenshot, sorted by category and card.', setup: 'Set up your cards · about 2 minutes' },
  budget: { name: 'Stick to a budget', desc: 'Everything in Track, plus monthly budgets and how much you can spend each day.', setup: 'Set up cards and budgets · about 5 minutes' },
  plan: { name: 'Save and plan', desc: 'Everything in Budget, plus a savings target, what friends or work owe you, balances that match your bank, and where the month will end.', setup: 'Set up cards, budgets, income and balances · about 10 minutes' }
};
const level = () => { const s = st(); return s && LEVELS.includes(s.level) ? s.level : 'plan'; };
const atLeast = l => LEVELS.indexOf(level()) >= LEVELS.indexOf(l);
// Brings older ledgers up to date. Returns true if settings changed.
// v2: a Special Spending category. v3: Special Spending is its own kind, next to Expense and Income,
// with its own categories (type 'sp'). Categories that were outside the budget move there, and the old
// Special Spending category becomes Others.
function migrate(s) {
  if (!s || (s.v || 1) >= 3) return false;
  const list = s.categories || (s.categories = []);
  if ((s.v || 1) < 2 && !list.some(c => c.id === 'special')) {
    let at = -1; list.forEach((c, i) => { if (c.type === 'exp') at = i; });
    list.splice(at + 1, 0, { id: 'special', name: 'Special Spending', type: 'exp', budget: null, outside: true });
  }
  list.forEach(c => {
    if (c.type !== 'exp' || !c.outside) return;
    c.type = 'sp'; c.budget = null; delete c.outside; delete c.freq;
    if (c.id === 'special' && c.name === 'Special Spending') c.name = 'Others';
  });
  if (!list.some(c => c.type === 'sp')) {
    let at = -1; list.forEach((c, i) => { if (c.type === 'exp') at = i; });
    list.splice(at + 1, 0, { id: list.some(c => c.id === 'special') ? 'c' + newId() : 'special', name: 'Others', type: 'sp', budget: null });
  }
  s.v = 3;
  return true;
}

function makeDemo() {
  let seed = 7;
  const rnd = () => { seed = (seed * 16807) % 2147483647; return (seed - 1) / 2147483646; };
  const pick = a => a[Math.floor(rnd() * a.length)];
  const s = defaultSettings('plan');
  s.accounts = [
    { id: 'demo-a', name: 'Rewards Visa', last4: '4821', kind: 'credit' },
    { id: 'demo-b', name: 'Cashback Mastercard', last4: '0937', kind: 'credit' },
    { id: 'demo-c', name: 'Savings debit', last4: '5520', kind: 'debit' }
  ];
  const budgets = { food: 450, groceries: 300, transport: 160, shopping: 250, bills: 180, subs: 45, fun: 120, care: 60 };
  s.categories.forEach(c => { if (budgets[c.id]) c.budget = budgets[c.id]; });
  const tripYm = addMonths(ymOf(todayISO()), -1);
  s.categories.splice(s.categories.findIndex(c => c.id === 'special'), 0, { id: 'demo-trip', name: 'Bali trip', type: 'sp', budget: null, from: tripYm + '-10', to: tripYm + '-14' });
  const M = {
    food: [['Ya Kun Kaya Toast', 4, 9], ['Toast Box', 5, 11], ['Hawker centre', 4, 9], ['Din Tai Fung', 38, 85], ['GrabFood', 14, 32], ['Starbucks', 6, 10]],
    groceries: [['FairPrice', 18, 95], ['Sheng Siong', 12, 60], ['Cold Storage', 25, 80]],
    transport: [['Bus/MRT', 1.2, 2.4], ['Grab ride', 11, 26], ['Gojek ride', 9, 20]],
    shopping: [['Shopee', 12, 70], ['Uniqlo', 30, 90], ['Muji', 15, 55]],
    fun: [['Golden Village', 14, 30], ['Klook', 25, 60]],
    care: [['Guardian', 8, 30], ['Watsons', 10, 28]]
  };
  const months = {};
  const nowYm = ymOf(todayISO());
  const today = new Date().getDate();
  for (let k = -5; k <= 0; k++) {
    const ym = addMonths(nowYm, k);
    const last = k === 0 ? today : daysIn(ym);
    const txns = [];
    const add = (day, cat, m, amt, acc, type) => { if (day > last) return; txns.push({ id: newId(), d: ym + '-' + pad(day), amt: round2(amt), type: type || 'exp', acc, cat, m, raw: '', src: 'demo', t: Date.now() }); };
    for (let day = 1; day <= last; day++) {
      const n = rnd() < .35 ? 1 : rnd() < .7 ? 2 : 3;
      for (let j = 0; j < n; j++) {
        const cat = pick(['food', 'food', 'food', 'transport', 'transport', 'groceries', 'shopping', 'fun', 'care']);
        if ((cat === 'shopping' || cat === 'fun' || cat === 'care') && rnd() < .6) continue;
        const [m, lo, hi] = pick(M[cat]);
        add(day, cat, m, lo + rnd() * (hi - lo), cat === 'transport' && m === 'Bus/MRT' ? 'demo-c' : pick(['demo-a', 'demo-a', 'demo-b']));
      }
    }
    add(3, 'subs', 'Spotify', 11.98, 'demo-b'); add(8, 'subs', 'Netflix', 22.98, 'demo-b'); add(12, 'subs', 'iCloud+', 4.48, 'demo-a');
    add(14, 'bills', 'Singtel mobile', 42.9, 'demo-a'); add(20, 'bills', 'SP Group', 96 + rnd() * 40, 'demo-c');
    add(26, 'cashback', 'Card cashback', 18 + rnd() * 10, 'demo-b', 'inc');
    add(25, 'salary', 'Salary', 5200, 'demo-c', 'inc');
    if (k === -4) add(18, 'special', 'Sofa', 890, 'demo-b');
    if (k === -2) add(9, 'demo-trip', 'Flights to Bali', 486.4, 'demo-a');
    if (k === -1) { add(10, 'demo-trip', 'Villa in Ubud', 412.6, 'demo-a'); add(11, 'demo-trip', 'Dinner in Seminyak', 68.2, 'demo-b'); add(12, 'demo-trip', 'Grab Bali', 14.8, 'demo-a'); add(13, 'demo-trip', 'Spa', 45, 'demo-b'); }
    months[ym] = { month: ym, txns };
  }
  // Starting balances, then each card's bill is paid from the savings account on the 12th.
  const first = addMonths(nowYm, -5);
  [['demo-c', 6400], ['demo-a', 0], ['demo-b', 0]].forEach(([acc, bal]) => months[first].txns.push({ id: newId(), d: first + '-01', amt: bal, type: 'adj', acc, cat: '', m: 'Starting balance', raw: '', src: 'demo', t: 0, bal, first: true }));
  for (let k = -4; k <= 0; k++) {
    const ym = addMonths(nowYm, k), prev = addMonths(ym, -1);
    if (k === 0 && today < 12) continue;
    ['demo-a', 'demo-b'].forEach(acc => {
      const owed = months[prev].txns.reduce((n, t) => n + (t.acc !== acc ? 0 : t.type === 'exp' ? t.amt : t.type === 'inc' ? -t.amt : 0), 0);
      if (owed > 0) months[ym].txns.push({ id: newId(), d: ym + '-12', amt: round2(owed), type: 'xfer', acc: 'demo-c', to: acc, cat: '', m: 'Card payment', raw: '', src: 'demo', t: Date.now() });
    });
  }
  s.payFrom = { 'demo-a': 'demo-c', 'demo-b': 'demo-c' };
  s.expIncome = 5200;
  s.spBudgets = { [first.slice(0, 4)]: 2400 };
  return { settings: s, months };
}

/* ---------- state ---------- */
const S = {
  tab: 'stats',
  month: ymOf(todayISO()),
  mode: 'loading',        // loading | device | memory
  demo: false,
  persisted: null,
  real: { settings: null, months: {} },
  demoData: null,
  filterAcc: null, filterCat: null,
  statsBy: 'cat',
  budgetEdit: false,
  bgtFrom: null,          // the budget open in the Budget tab: its start month, '' for the first one, null for this month's
  sheet: null,
  imp: { files: [], accountId: lsGet('snapledger:lastCard') || '', text: '', status: 'idle', rows: [], skipped: [], notes: '', error: '', phase: '', stopped: false, source: '', showSource: false, fromInbox: null },
  inbox: null,            // payments from email: link, key and waiting payments, kept outside backups
  photo: null,            // your own success-screen photo (a data URL), kept on this phone outside backups
  inboxBusy: false
};
const data = () => S.demo ? S.demoData : S.real;
const st = () => data().settings;
const mo = () => data().months;
const cats = () => (st() && st().categories) || [];
const accts = () => (st() && st().accounts) || [];
const cur = () => (st() && st().cur) || 'S$';
const catById = id => cats().find(c => c.id === id);
const accById = id => accts().find(a => a.id === id);
const catName = id => (catById(id) || { name: 'Uncategorised' }).name;
const accName = id => { const a = accById(id); return a ? a.name + (a.last4 ? ' ••' + a.last4 : '') : 'No card'; };
const monthTx = ym => (mo()[ym] && mo()[ym].txns) || [];
const kindOf = t => t.type === 'xfer' ? 'xfer' : t.type === 'adj' ? 'adj' : t.type === 'back' ? 'back' : t.type === 'inc' ? 'inc' : t.amt < 0 ? 'ref' : isOutside(t.cat) ? 'sp' : 'exp';
/* Paid for someone else: an expense can carry t.owed = { by: 'work' | 'friends', amt }, the part
   that will be paid back. Balances still take the full charge, but only your share counts as
   spending. Money coming back is a payback (type 'back'): it raises the account it lands in and
   isn't income. Paybacks settle a group's oldest claims first. */
const OWERS = [['work', 'Work'], ['friends', 'Friends']];
const owerName = by => (OWERS.find(o => o[0] === by) || [by, 'Someone'])[1];
const owedOf = t => t.type === 'exp' && t.owed && t.owed.amt > 0 && t.amt > 0 ? Math.min(t.owed.amt, t.amt) : 0;
const spendAmt = t => t.type === 'exp' ? round2(t.amt - owedOf(t)) : 0;
const accShort = id => (accById(id) || { name: 'No card' }).name;
/* Special Spending is its own kind, next to Expense and Income: one-offs and trips that sit outside the
   monthly budget. Its entries are expenses (type 'exp') in a Special Spending category (type 'sp'), so
   balances, cards and what others owe you work the same. They count toward net savings only.
   A category can have dates, for a trip. Choosing Special Spending for an entry dated within them picks the trip. */
const SP_NAME = 'Special Spending';
const isSpCat = c => !!c && c.type === 'sp';
const isOutside = id => isSpCat(catById(id));
const spCats = () => cats().filter(isSpCat);
const hasDates = c => !!(c && c.from && c.to);
const addDays = (iso, k) => { const dt = new Date(iso + 'T00:00:00'); dt.setDate(dt.getDate() + k); return isoOf(dt); };
// The trip a date falls in (the latest one, if they overlap).
const tripOn = d => (d && spCats().filter(c => hasDates(c) && d >= c.from && d <= c.to).sort((a, b) => b.from.localeCompare(a.from))[0]) || null;
// A trip stays in the pickers until a month after it ends, or for entries dated within it.
const spOpen = (c, d) => !hasDates(c) || c.to >= addDays(todayISO(), -30) || (!!d && d >= c.from && d <= c.to);
// A trip's dates, saying the month and year once when both ends share them: "1 – 9 Jan 2027".
const tripRange = c => {
  if (!hasDates(c)) return '';
  if (c.from === c.to) return fmtDate(c.to);
  const same = n => c.from.slice(0, n) === c.to.slice(0, n), a = fmtDate(c.from);
  return `${same(7) ? +c.from.slice(8) : same(4) ? a.replace(/ \d{4}$/, '') : a} – ${fmtDate(c.to)}`;
};
/* Budgets can change over time. The first budget lives on the categories (c.budget, c.freq) and in
   settings.expIncome. Each later one is in settings.plans, sorted by start month, as { from: 'YYYY-MM',
   budgets: { catId: amount }, monthly: [catId], income }, and holds from its first month until the next
   one starts. So a new budget for 2027 leaves 2026 as it was. */
const thisYm = () => ymOf(todayISO());
const plans = () => (st() && st().plans) || [];
const planOn = ym => plans().filter(p => p.from <= ym).pop() || null;
const planAt = from => plans().find(p => p.from === from) || null;
// A category as a budget has it: its amount, and whether it's a monthly bill.
const catRaw = (c, p) => p ? Object.assign({}, c, { budget: p.budgets[c.id] || null, freq: p.monthly.includes(c.id) ? 'monthly' : undefined }) : c;
// With weekday and weekend amounts, their category's budget is worked out from the calendar for the month asked for.
const catIn = (c, p, ym) => { const a = allowIn(p); return a && a.cat === c.id ? Object.assign({}, c, { budget: allowMonth(a, ym || planMonth(p)), freq: undefined }) : catRaw(c, p); };
// Budgets before any days are taken off.
const budgetFull = (ym = thisYm()) => { const p = planOn(ym); return cats().filter(c => c.type === 'exp').map(c => catIn(c, p, ym)).filter(c => c.budget > 0); };
/* Days off budget, like days overseas, are in settings.off as a sorted list of dates. A day off takes its own
   share out of that month's daily budgets, and the other days keep theirs. Monthly bills stay as they are.
   full keeps the amount without days off. What's spent on a day off still counts toward the month. */
const offDays = () => (st() && st().off) || [];
const isOff = iso => offDays().includes(iso);
const offIn = ym => offDays().filter(d => ymOf(d) === ym).length;
const budgetCats = (ym = thisYm()) => {
  const l = budgetFull(ym), off = offIn(ym); if (!off) return l;
  return l.map(c => { if (isMonthly(c)) return c; const x = Object.assign({}, c, { full: c.budget }); x.budget = shareFrom(x, ym, 1, daysIn(ym)); return x; }).filter(c => c.budget > 0);
};
// Days with a budget from one day of a month to another, both included.
const onDays = (ym, d1, d2) => { let n = 0; for (let d = d1; d <= d2; d++) if (!isOff(ym + '-' + pad(d))) n++; return n; };
const incomeIn = p => { const v = p ? p.income : st().expIncome; return v > 0 ? v : 0; };
const incomeOn = ym => incomeIn(planOn(ym));
const billOn = (id, iso) => { const c = catById(id); return !!c && isMonthly(catIn(c, planOn(ymOf(iso)))); };
// The savings target is what's left of expected income once every monthly budget is spent.
const saveTarget = (ym = thisYm()) => { const inc = incomeOn(ym), b = budgetCats(ym).reduce((n, c) => n + c.budget, 0); return inc > b ? round2(inc - b) : 0; };
// The budget open in the Budget tab (null for the first one), and a month it applies to.
const openPlan = () => S.bgtFrom === null ? planOn(thisYm()) : planAt(S.bgtFrom);
const planMonth = p => p ? p.from : plans().length ? addMonths(plans()[0].from, -1) : thisYm();
const targetText = () => { const p = openPlan(); return !incomeIn(p) ? 'Not set' : money(saveTarget(planMonth(p)), 0); };
// Monthly categories (c.freq === 'monthly') are bills that land once a month, like rent or utilities.
// They're judged against their own budget only, not the daily pace.
const isMonthly = c => !!c && c.freq === 'monthly';
/* One category, usually food, can have an amount a day for weekdays and another for weekends. It's kept
   with each budget as allow: { cat, wd, we, from }, where from is the day the weekend starts (5 for
   Friday, 6 for Saturday), so a new budget can change it. Its monthly budget is worked out from the
   calendar, and the daily allowance follows each day's amount. */
const allowRaw = p => (p ? p.allow : st() && st().allow) || {};
const allowIn = p => { const a = allowRaw(p); return a.wd > 0 && a.we > 0 && catById(a.cat) ? a : null; };
const allowOn = iso => allowIn(planOn(ymOf(iso)));
const weekday = iso => new Date(iso + 'T00:00:00').getDay();
const allowAmt = (a, iso) => { const d = weekday(iso); return d === 0 || d === 6 || (d === 5 && a.from !== 6) ? a.we : a.wd; };
const allowMonth = (a, ym) => { let n = 0; for (let d = 1; d <= daysIn(ym); d++) n += allowAmt(a, ym + '-' + pad(d)); return round2(n); };
const allowWeek = a => round2(a.from === 6 ? a.wd * 5 + a.we * 2 : a.wd * 4 + a.we * 3);
const allowDays = a => a.from === 6 ? ['Monday to Friday', 'Saturday and Sunday'] : ['Monday to Thursday', 'Friday to Sunday'];
// A category's budget for one day: its allowance, or an even share of the month. A day off has none.
const dayShare = (c, iso) => { if (isOff(iso)) return 0; const a = allowOn(iso); return a && a.cat === c.id ? allowAmt(a, iso) : (c.full || c.budget) / daysIn(ymOf(iso)); };
// A category's budget from one day of a month to another, both included.
const shareFrom = (c, ym, d1, d2) => { let n = 0; for (let d = d1; d <= d2; d++) n += dayShare(c, ym + '-' + pad(d)); return round2(n); };
// Taxi and ride-hailing trips, told apart by name. Food delivery from the same apps isn't one.
const RIDE_RE = /\b(grab(?!\s*-?(food|mart|express|gift))|gojek|taxi|cab(charge)?\b|cdg|comfort|citycab|uber(?!\s*eats)|lyft|ryde|tada|zig)/i;
const allTx = () => Object.values(mo()).reduce((a, m) => a.concat((m && m.txns) || []), []);
const isLiab = a => !!a && a.kind === 'credit';
const fmtDate = iso => new Date(iso + 'T00:00:00').toLocaleDateString('en-SG', { day: 'numeric', month: 'short', year: iso.slice(0, 4) === todayISO().slice(0, 4) ? undefined : 'numeric' });
// Stats shows every amount in whole dollars (set while it renders); elsewhere, cents.
let moneyDp = null;
const money = (n, dp = 2) => { const d = moneyDp === null ? dp : moneyDp; return (n < 0 ? '−' : '') + cur() + Math.abs(n).toLocaleString('en-SG', { minimumFractionDigits: d, maximumFractionDigits: d }); };
const txCount = () => Object.values(mo()).reduce((n, m) => n + ((m && m.txns) || []).length, 0);

/* ---------- storage: IndexedDB on this device ---------- */
const IDB = {
  db: null,
  open() {
    return new Promise((res, rej) => {
      let r;
      try { r = indexedDB.open('snapledger', 1); } catch (e) { rej(e); return; }
      r.onupgradeneeded = () => { if (!r.result.objectStoreNames.contains('kv')) r.result.createObjectStore('kv'); };
      r.onsuccess = () => { this.db = r.result; res(); };
      r.onerror = () => rej(r.error);
      r.onblocked = () => rej(new Error('blocked'));
    });
  },
  store(mode) { return this.db.transaction('kv', mode).objectStore('kv'); },
  req(r) { return new Promise((res, rej) => { r.onsuccess = () => res(r.result); r.onerror = () => rej(r.error); }); },
  set(k, v) { return this.req(this.store('readwrite').put(v, k)); },
  async entries() {
    const s = this.store('readonly');
    const [keys, vals] = await Promise.all([this.req(s.getAllKeys()), this.req(s.getAll())]);
    return keys.map((k, i) => [k, vals[i]]);
  },
  replaceAll(pairs) {
    return new Promise((res, rej) => {
      const t = this.db.transaction('kv', 'readwrite'), s = t.objectStore('kv');
      s.clear();
      pairs.forEach(([k, v]) => s.put(v, k));
      t.oncomplete = () => res(); t.onerror = () => rej(t.error); t.onabort = () => rej(t.error);
    });
  }
};
const Store = {
  async init() {
    try {
      await IDB.open();
      S.mode = 'device';
      const all = await IDB.entries();
      let settings = null; const months = {};
      all.forEach(([k, v]) => { if (k === 'settings') settings = v; else if (k === 'inbox') S.inbox = v; else if (k === 'photo') S.photo = v || null; else if (String(k).startsWith('month:')) months[String(k).slice(6)] = v; });
      if (settings) { const changed = migrate(settings); S.real = { settings, months }; S.demo = false; if (changed) saveSettings(); render(); }
      else enterDemo();
      if (navigator.storage && navigator.storage.persist) navigator.storage.persist().then(p => { S.persisted = p; }).catch(() => {});
    } catch (e) {
      S.mode = 'memory';
      enterDemo();
      showFatal("This browser won't let the app save anything (Private Browsing may be on). Open it from your home screen or turn Private Browsing off.");
    }
  },
  setSettings(obj) { return S.mode === 'device' ? IDB.set('settings', obj) : Promise.resolve(); },
  setMonth(ym, obj) { return S.mode === 'device' ? IDB.set('month:' + ym, obj) : Promise.resolve(); },
  replaceAll(settings, months) {
    if (S.mode !== 'device') return Promise.resolve();
    // The email inbox link and your success-screen photo aren't part of a backup, so restoring one keeps them.
    return IDB.replaceAll([['settings', settings]].concat(S.inbox ? [['inbox', clone(S.inbox)]] : [], S.photo ? [['photo', S.photo]] : [], Object.keys(months).map(ym => ['month:' + ym, months[ym]])));
  }
};
let queue = Promise.resolve();
function enqueue(fn) {
  queue = queue.then(fn).catch(() => { toast("Couldn't save that change on this phone. Try again."); });
  return queue;
}
function saveSettings() { if (S.demo) return; const snap = clone(S.real.settings); enqueue(() => Store.setSettings(snap)); }
function saveMonth(ym) { if (S.demo) return; const snap = { month: ym, txns: clone(monthTx(ym)) }; enqueue(() => Store.setMonth(ym, snap)); }

function enterDemo() {
  S.demoData = S.demoData || makeDemo();
  S.demo = true;
  render();
}
function startLedger(lvl) {
  S.real.settings = defaultSettings(lvl);
  S.real.months = {};
  S.demo = false;
  S.filterAcc = null; S.filterCat = null;
  saveSettings();
  S.tab = 'cards';
  render();
  openSheet({ kind: 'card', id: null, first: true });
}
function showFatal(msg) {
  S.fatal = msg || 'Something went wrong. Close the app and open it again.';
  renderBanner();
}

/* ---------- backup ---------- */
async function shareFile(name, text, type) {
  const file = new File([text], name, { type });
  try {
    if (navigator.canShare && navigator.canShare({ files: [file] })) { await navigator.share({ files: [file], title: name }); return true; }
  } catch (e) { if (e && e.name === 'AbortError') return false; }
  const url = URL.createObjectURL(file);
  const a = document.createElement('a'); a.href = url; a.download = name; document.body.appendChild(a); a.click(); a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 5000);
  return true;
}
async function backupNow() {
  if (S.demo) { toast('Start your ledger first. The example data has nothing to back up.'); return; }
  const body = JSON.stringify({ app: 'snapledger', v: 1, exported: new Date().toISOString(), settings: S.real.settings, months: S.real.months });
  const ok = await shareFile('snap-ledger-backup-' + todayISO() + '.json', body, 'application/json');
  if (ok) { S.real.settings.lastBackup = todayISO(); saveSettings(); if (S.sheet && S.sheet.kind === 'settings') renderSheet(); toast('Backup ready. Save it to Files or iCloud Drive.'); }
}
async function readBackup(file) {
  try {
    const j = JSON.parse(await file.text());
    if (!j || j.app !== 'snapledger' || !j.settings || typeof j.months !== 'object') throw new Error('shape');
    if (!Array.isArray(j.settings.categories) || !Array.isArray(j.settings.accounts)) throw new Error('shape');
    const n = Object.values(j.months).reduce((c, m) => c + ((m && m.txns) || []).length, 0);
    openSheet({ kind: 'restore', backup: j, count: n });
  } catch (e) { toast("That file isn't a Snap Ledger backup."); }
}
async function restoreBackup(j) {
  const settings = clone(j.settings), months = {};
  migrate(settings);
  Object.keys(j.months).forEach(ym => { if (/^\d{4}-\d{2}$/.test(ym) && j.months[ym] && Array.isArray(j.months[ym].txns)) months[ym] = { month: ym, txns: clone(j.months[ym].txns) }; });
  try { await Store.replaceAll(settings, months); }
  catch (e) { toast("Couldn't restore on this phone. Try again."); return; }
  S.real = { settings, months }; S.demo = false; S.filterAcc = null; S.filterCat = null;
  undoCheck();
  closeSheet(); S.tab = 'ledger'; render(); toast('Backup restored.');
}

/* ---------- aggregation ---------- */
function spendByCat(ym, accFilter) {
  const m = {};
  monthTx(ym).forEach(t => { if (t.type !== 'exp') return; if (accFilter && t.acc !== accFilter) return; m[t.cat] = (m[t.cat] || 0) + spendAmt(t); });
  return m;
}
function spendByAcc(ym) {
  const m = {};
  monthTx(ym).forEach(t => { if (t.type !== 'exp') return; m[t.acc] = (m[t.acc] || 0) + spendAmt(t); });
  return m;
}
function totals(list) {
  let spent = 0, income = 0;
  list.forEach(t => { if (t.type === 'exp') spent += spendAmt(t); else if (t.type === 'inc') income += t.amt; });
  return { spent: round2(spent), income: round2(income) };
}
function elapsedFrac(ym) {
  const now = ymOf(todayISO());
  if (ym < now) return 1;
  if (ym > now) return 0;
  return new Date().getDate() / daysIn(ym);
}
// Over: past the month's budget. At risk: within budget but above the run rate (budget spread
// evenly over the month, up to today). On track: at or under the run rate.
function budgetStatus(spent, budget, frac, rr) {
  if (!(budget > 0)) return null;
  const runRate = rr !== undefined ? rr : budget * Math.min(1, Math.max(0, frac));
  if (spent > budget + 0.004) return { k: 'bad', rank: 0, icon: ICON.over, label: 'Over', over: spent - budget, ahead: spent - runRate, runRate };
  if (frac < 1 && spent > runRate + 0.004) return { k: 'warn', rank: 1, icon: ICON.warn, label: 'At risk', ahead: spent - runRate, runRate };
  return { k: 'good', rank: 2, icon: ICON.ok, label: frac >= 1 ? 'Within budget' : 'On track', under: runRate - spent, runRate };
}

/* ---------- balances ----------
   An account's balance starts from the latest figure you entered from your bank app. That figure is
   kept on a balance entry (type 'adj', figure in .bal). Entries dated after that day, or dated the
   same day and added after it, move the balance. Anything dated earlier is taken as already in the
   bank's figure, and anything dated after today hasn't happened yet. Balances are kept as net worth:
   accounts positive, card debt negative. shown() turns that into what the bank app shows. */
const sameOrAfter = (t, cp) => t.d > cp.d || (t.d === cp.d && (t.t || 0) > (cp.t || 0));
// The day money actually moved. A future-dated entry marked as already paid (t.paid) moves the
// balance from that day, while budgets and Stats still count it on its own date.
const moneyDay = t => t.paid && t.paid < t.d ? t.paid : t.d;
const shown = (a, v) => isLiab(a) ? -v : v;
function flowOf(t, id) {
  if (t.type === 'exp') return t.acc === id ? -t.amt : 0;
  if (t.type === 'inc' || t.type === 'back') return t.acc === id ? t.amt : 0;
  if (t.type === 'xfer') return (t.to === id ? t.amt : 0) - (t.acc === id ? t.amt : 0);
  return 0;
}
function balances() {
  const all = allTx(), out = {}, today = todayISO();
  all.forEach(t => { if (t.type === 'adj' && isFinite(t.bal) && accById(t.acc)) { const o = out[t.acc]; if (!o || sameOrAfter(t, o.cp)) out[t.acc] = { cp: t, v: 0 }; } });
  Object.keys(out).forEach(id => {
    const cp = out[id].cp; let v = cp.bal;
    all.forEach(t => {
      if (t.type === 'adj' || (t.acc !== id && t.to !== id)) return;
      const md = moneyDay(t);
      if (md <= today && sameOrAfter({ d: md, t: t.t }, cp)) v += flowOf(t, id);
    });
    out[id].v = round2(v);
  });
  return out;
}
// What each group still owes you. Paybacks settle claims oldest first, so one lump sum can clear several.
// A payback can say which claims it pays for (t.alloc = [{ id, amt }]). Those are applied first,
// then anything left over clears the oldest claims. skipId leaves one payback out (for editing it).
function owedState(skipId) {
  const all = allTx(), out = {};
  OWERS.forEach(([by]) => {
    const claims = all.filter(t => owedOf(t) && t.owed.by === by).sort((a, b) => a.d.localeCompare(b.d) || (a.t || 0) - (b.t || 0));
    const backs = all.filter(t => t.type === 'back' && t.by === by && t.id !== skipId);
    const left = {}; claims.forEach(t => { left[t.id] = owedOf(t); });
    const got = {}; // what each claim has received, and from which paybacks
    let pool = 0;
    backs.forEach(b => {
      let rem = b.amt;
      (b.alloc || []).forEach(a => {
        if (!(a.id in left) || rem <= 0) return;
        const use = round2(Math.min(a.amt, left[a.id], rem));
        left[a.id] = round2(left[a.id] - use); rem = round2(rem - use);
        (got[a.id] || (got[a.id] = [])).push(b.id);
      });
      pool = round2(pool + rem);
    });
    const list = claims.map(t => {
      const use = Math.min(pool, left[t.id]); pool = round2(pool - use);
      return { t, owed: owedOf(t), left: round2(left[t.id] - use) };
    });
    const claimed = round2(claims.reduce((n, t) => n + owedOf(t), 0)), paid = round2(backs.reduce((n, t) => n + t.amt, 0));
    out[by] = { list, open: list.filter(c => c.left > 0.004), outstanding: round2(claimed - paid) };
  });
  return out;
}
// The tick list of claims on a payback: open ones for that group, plus any this payback already covers.
function settleList(by, t, preset) {
  const st0 = owedState(t ? t.id : null)[by], mine = new Set(((t && t.alloc) || []).map(a => a.id).concat(preset ? [preset] : []));
  const rows = st0.list.filter(c => c.left > 0.004 || mine.has(c.t.id));
  if (!rows.length) return `<p class="muted" style="font-size:13px;margin:0 0 12px">Nothing open for ${esc(owerName(by))} right now.</p>`;
  return rows.map(c => `<label class="set-row"><input type="checkbox" data-claim="${esc(c.t.id)}" data-left="${c.left.toFixed(2)}"${mine.has(c.t.id) ? ' checked' : ''}>
    <span class="set-m">${esc(c.t.m || catName(c.t.cat))} <span class="muted">${esc(fmtDate(c.t.d))}</span></span><span class="num">${money(c.left)}${c.left < c.owed - 0.004 ? ` <span class="muted">of ${money(c.owed)}</span>` : ''}</span></label>`).join('');
}
function tickedClaims() { return [...document.querySelectorAll('#f-set [data-claim]:checked')].map(e => ({ id: e.dataset.claim, left: +e.dataset.left })); }
function fillFromTicks() {
  const a = $('#f-amt'); if (!a || !S.sheet) return;
  if (a.value && !S.sheet.amtAuto) return;
  const sum = round2(tickedClaims().reduce((n, c) => n + c.left, 0));
  a.value = sum > 0 ? sum.toFixed(2) : ''; S.sheet.amtAuto = true;
}
function paidFor(t) {
  const a = t.alloc || []; if (!a.length) return '';
  if (a.length > 1) return ` · for ${a.length} claims`;
  const c = allTx().find(x => x.id === a[0].id);
  return c ? ` · for ${esc(c.m || catName(c.cat))}` : '';
}
// Cards tab: what Work and Friends still owe you, with their open claims (oldest first).
function owedSection(ow) {
  const any = OWERS.some(([by]) => ow[by].list.length || Math.abs(ow[by].outstanding) > 0.004);
  if (!any) return '';
  let h = `<section class="sec" id="owed"><div class="sec-h"><h2>Owed to you${iBtn('ow')}</h2></div>${info('ow', '<p class="hero-note">Mark an expense as paid back by Work or Friends when you add or edit it. Tap a claim to record a payback for it, or tick several at once for a lump sum.</p>')}`;
  h += OWERS.map(([by, name]) => {
    const o = ow[by];
    if (!o.list.length && Math.abs(o.outstanding) < 0.005) return '';
    // The six oldest claims, or all of them once you tap Show all.
    const all = !!(S.owedAll && S.owedAll[by]), open = all ? o.open : o.open.slice(0, 6);
    return `<div class="ow-grp">
      <div class="ow-top"><span class="ow-name">${esc(name)}</span><span class="num ow-amt${o.outstanding < -0.004 ? ' t-good' : ''}">${o.outstanding < -0.004 ? `${money(-o.outstanding)} extra paid` : money(o.outstanding)}</span></div>
      ${open.length ? `<div class="ow-list">${open.map(c => `<button class="ow-row" data-act="edit-tx" data-id="${esc(c.t.id)}" data-ym="${esc(ymOf(c.t.d))}"><span>${esc(c.t.m || catName(c.t.cat))} <span class="muted">${esc(fmtDate(c.t.d))}</span></span><span class="num">${money(c.left)}${c.left < c.owed - 0.004 ? ` <span class="muted">of ${money(c.owed)}</span>` : ''}</span></button>`).join('')}${o.open.length > 6 ? `<button class="ow-more" data-act="ow-all" data-by="${by}" aria-expanded="${all}">${all ? `Show fewer${ICON.up}` : `Show all ${o.open.length}${ICON.down}`}</button>` : ''}</div>`
        : `<p class="muted" style="font-size:13px;margin:4px 0 0">All settled.</p>`}
      <button class="btn small wide" data-act="new-payback" data-by="${by}" style="margin-top:8px">Record a payback from ${esc(name)}</button>
    </div>`;
  }).join('');
  return h + `</section>`;
}
// How a correction reads: the change in what the bank app shows.
function adjText(t) {
  if (t.first) return 'Start';
  const d = round2(shown(accById(t.acc), t.amt));
  return Math.abs(d) < 0.005 ? 'Matched' : (d > 0 ? '+' : '') + money(d);
}
function balDiffNote(id, x) {
  const a = accById(id), b = balances()[id];
  if (!b) return '';
  if (!isFinite(x)) return 'Enter the figure to see the difference.';
  const diff = round2(x - shown(a, b.v));
  if (Math.abs(diff) < 0.005) return '<span class="t-good">Matches. Saving records the check.</span>';
  return `${isLiab(a) ? 'You owe' : 'Your bank shows'} <b class="num">${money(Math.abs(diff))}</b> ${diff > 0 ? 'more' : 'less'} than expected. Saving adds a correction for the difference.`;
}
const checkedOn = d => d === todayISO() ? 'today' : fmtDate(d);
// Records a figure from the bank app as the account's new starting point. Only the latest entry
// counts, so a matching check made again on the same day replaces the earlier one (no repeats).
function recordBalance(a, bal) {
  const b = balances()[a.id], amt = b ? round2(bal - b.v) : bal, match = !!b && Math.abs(amt) < 0.005;
  const d = todayISO(), ym = ymOf(d);
  if (!mo()[ym]) mo()[ym] = { month: ym, txns: [] };
  const old = match && b.cp.d === d && !b.cp.first && Math.abs(b.cp.amt) < 0.005 ? b.cp : null;
  if (old) mo()[ym].txns = monthTx(ym).filter(t => t.id !== old.id);
  const rec = { id: newId(), d, amt: match ? 0 : amt, type: 'adj', acc: a.id, cat: '', m: !b ? 'Starting balance' : match ? 'Balance check' : 'Balance correction', raw: '', src: 'balance', t: Date.now(), bal };
  if (!b) rec.first = true;
  mo()[ym].txns.push(rec); saveMonth(ym);
  return { rec, old, b, match, ym };
}
function saveBalance() {
  const a = S.sheet && accById(S.sheet.id); if (!a) return;
  const x = parseAmt($('#b-val').value);
  if (!isFinite(x)) return flagField('b-val', 'Enter the figure from your bank app.');
  const r = recordBalance(a, round2(isLiab(a) ? -x : x));
  closeSheet(); render();
  toast(!r.b ? 'Balance set.' : r.match ? 'Balance matches.' : 'Correction added.');
}
// One tap when the bank app shows what Snap Ledger expects: records a check at that figure, with an undo.
function confirmBalance(id) {
  const a = accById(id), b = a && balances()[id]; if (!b) return;
  const r = recordBalance(a, b.v);
  if (S.sheet) closeSheet();
  const keep = () => { const y = window.scrollY; render(); window.scrollTo(0, y); };
  keep();
}
// Transfers: which account usually pays a card or tops up a wallet, and where an outgoing payment went.
function suggestFrom(to) {
  const pf = (st().payFrom || {})[to];
  if (pf && pf !== to && accById(pf)) return pf;
  const a = accts().find(x => x.id !== to && x.kind === 'debit') || accts().find(x => x.id !== to && !isLiab(x));
  return a ? a.id : '';
}
function suggestTo(from, raw, kind) {
  const others = accts().filter(a => a.id !== from);
  const up = String(raw || '').toUpperCase();
  if (up) {
    const words = n => String(n).toUpperCase().split(/[^A-Z0-9]+/).filter(w => w.length >= 3 && !/^(CARD|CREDIT|DEBIT|BANK|ACCOUNT|THE|VISA|MASTERCARD|PLATINUM|SAVINGS|WALLET|CASH|GOLD|REWARDS|CASHBACK)$/.test(w));
    const hits = others.map(a => ({ a, n: words(a.name).filter(w => up.includes(w)).length })).filter(h => h.n).sort((x, y) => y.n - x.n);
    if (hits.length && (hits.length === 1 || hits[0].n > hits[1].n)) return hits[0].a.id;
  }
  if (kind === 'topup') { const w = others.filter(a => a.kind === 'wallet'); if (w.length === 1) return w[0].id; }
  const paid = Object.keys(st().payFrom || {}).filter(to => st().payFrom[to] === from && to !== from && accById(to));
  if (paid.length === 1) return paid[0];
  if (raw !== undefined) return '';
  const c = others.find(isLiab) || others[0];
  return c ? c.id : '';
}
function rememberPayFrom(from, to) { if (!accById(from) || !accById(to)) return; (st().payFrom || (st().payFrom = {}))[to] = from; }

/* ---------- quick picks when adding by hand ----------
   Merchants you've used, ranked by how often and how recently. Each one remembers the category and
   card you usually pair with it (the most common pair in its last 8 uses, ties to the latest). */
function merchantIndex() {
  const now = Date.now(), map = new Map();
  allTx().forEach(t => {
    if ((t.type !== 'exp' && t.type !== 'inc') || !t.m) return;
    const k = t.m.trim().toLowerCase(); if (!k || k === 'unnamed') return;
    const age = (now - new Date(t.d + 'T00:00:00')) / 864e5;
    let e = map.get(k); if (!e) map.set(k, e = { k, score: 0, uses: [] });
    e.score += age <= 60 ? 1 : age <= 180 ? 0.5 : 0.2;
    e.uses.push(t);
  });
  return [...map.values()].map(e => {
    e.uses.sort((a, b) => b.d.localeCompare(a.d) || (b.t || 0) - (a.t || 0));
    // A merchant's usual category comes from outside trips, if it's been used outside one.
    const home = e.uses.filter(t => !hasDates(catById(t.cat))), pool = home.length ? home : e.uses;
    const tally = {};
    pool.slice(0, 8).forEach((t, i) => { const key = [t.type, t.cat, t.acc].join('|'); tally[key] = (tally[key] || 0) + 1 - i * 0.01; });
    const [type, cat, acc] = Object.entries(tally).sort((a, b) => b[1] - a[1])[0][0].split('|');
    return { name: e.uses[0].m.trim(), key: e.k, score: e.score, latest: e.uses[0].d, type, cat, acc };
  }).filter(x => catById(x.cat) && accById(x.acc) && spOpen(catById(x.cat), todayISO())).sort((a, b) => b.score - a.score || b.latest.localeCompare(a.latest));
}
// Top picks for an empty box; otherwise names starting with what you typed, then words starting with it, then anything containing it.
function suggFor(q) {
  const s = S.sheet || {}, all = s.mIndex || (s.mIndex = merchantIndex());
  q = (q || '').trim().toLowerCase();
  if (!q) return all.slice(0, 8);
  const starts = [], words = [], has = [];
  all.forEach(x => { if (x.key.startsWith(q)) starts.push(x); else if (x.key.split(/[^a-z0-9]+/).some(w => w.startsWith(q))) words.push(x); else if (x.key.includes(q)) has.push(x); });
  return starts.concat(words, has).slice(0, 8);
}
function suggHtml(list) {
  if (S.sheet) S.sheet.sugg = list;
  if (!list.length) return '';
  return `<div class="chips sugg" role="group" aria-label="Merchants you use often">${list.map((x, i) => `<button type="button" class="chip" data-act="sugg" data-k="${i}" aria-label="${esc(x.name)}, ${hasDates(catById(x.cat)) ? '' : esc(catName(x.cat)) + ', '}${esc(accShort(x.acc))}">${esc(x.name)}</button>`).join('')}</div>`;
}
function applySugg(x) {
  $('#f-m').value = x.name;
  const kind = $('#f-kind'), cs = $('#f-cat'), xc = catById(x.cat), d = $('#f-date').value, sh = S.sheet;
  // Special Spending you chose yourself stays, with its category. Otherwise the merchant's usual category
  // fills in, also during a trip. One used only on trips counts as an expense like any other.
  const own = kind.value === 'sp' && !sh.suggSp;
  const k = x.type === 'inc' ? 'inc' : kind.value === 'ref' ? 'ref' : own || (isSpCat(xc) && !hasDates(xc)) ? 'sp' : 'exp';
  const cat = k === 'sp' && own ? cs.value : catFits(k, x.cat) ? x.cat : catFits(k, cs.value) ? cs.value : firstCat(catTypeOf(k));
  if (!(k === 'sp' && own)) { sh.suggSp = k === 'sp'; sh.spAuto = false; }
  kind.value = k; syncKind(k);
  $('#f-cat').innerHTML = catOptionsFor(k, cat, d);
  $('#f-acc').value = x.acc;
  ['#f-cat', '#f-acc'].forEach(sel => { const e = $(sel); e.classList.remove('filled'); void e.offsetWidth; e.classList.add('filled'); });
  $('#f-sugg').innerHTML = '';
  const a = $('#f-amt'); if (a && !a.value) a.focus();
}

/* ---------- options ---------- */
const catOptions = (type, sel, d) => cats().filter(c => c.type === type && (type !== 'sp' || c.id === sel || spOpen(c, d))).map(c => `<option value="${esc(c.id)}"${c.id === sel ? ' selected' : ''}>${esc(c.name)}</option>`).join('');
// The categories a kind of entry can use. A refund can be for an expense or for Special Spending.
const catTypeOf = kind => kind === 'inc' ? 'inc' : kind === 'sp' ? 'sp' : 'exp';
const catFits = (kind, id) => { const c = catById(id); return !!c && (kind === 'ref' ? c.type !== 'inc' : c.type === catTypeOf(kind)); };
const catOptionsFor = (kind, sel, d) => kind === 'ref'
  ? `<optgroup label="Expense">${catOptions('exp', sel)}</optgroup><optgroup label="${SP_NAME}">${catOptions('sp', sel, d)}</optgroup>`
  : catOptions(catTypeOf(kind), sel, d);
// Where a new Special Spending entry goes: the trip it's dated in, or the first category open for it.
const firstSp = d => (tripOn(d) || spCats().find(c => spOpen(c, d)) || spCats()[0] || {}).id || '';
const accOptions = sel => accts().map(a => `<option value="${esc(a.id)}"${a.id === sel ? ' selected' : ''}>${esc(a.name)}${a.last4 ? ' ••' + esc(a.last4) : ''}</option>`).join('');
const owerOptions = sel => OWERS.map(([v, l]) => `<option value="${v}"${v === sel ? ' selected' : ''}>${l}</option>`).join('');
const pickOptions = sel => `<option value=""${sel ? '' : ' selected'}>Pick…</option>` + accOptions(sel);
const kindOptions = (sel, withX) => [['exp', 'Expense'], ['sp', SP_NAME], ['ref', 'Refund'], ['inc', 'Income']].concat(withX ? [['xfer', 'Transfer']] : [], [['back', 'Payback']])
  .filter(([v]) => v === sel || !(v === 'xfer' || v === 'back') || atLeast('plan')).map(([v, l]) => `<option value="${v}"${v === sel ? ' selected' : ''}>${l}</option>`).join('');
const firstCat = type => (cats().find(c => c.type === type) || {}).id || '';

/* ---------- render: chrome ---------- */
function renderTop() {
  if (S.tab === 'import' || S.tab === 'budget' || S.tab === 'cards') {
    $('#top').innerHTML = `${undoHtml()}<div class="top-title">${S.tab === 'import' ? (S.imp.fromInbox ? 'From your bank emails' : 'Scan a statement') : S.tab === 'budget' ? 'Budgets' : 'Cards'}</div><button class="icon-btn" data-act="settings" aria-label="Settings">${ICON.gear}</button>`;
    return;
  }
  $('#top').innerHTML = `${undoHtml()}
    <div class="month">
      <button class="icon-btn" data-act="month" data-k="-1" aria-label="Previous month">${ICON.prev}</button>
      <button class="month-lab" data-act="this-month" title="Jump to this month">${esc(monthLabel(S.month))}</button>
      <button class="icon-btn" data-act="month" data-k="1" aria-label="Next month">${ICON.next}</button>
    </div>
    <button class="icon-btn" data-act="settings" aria-label="Settings">${ICON.gear}</button>`;
}
function renderBanner() {
  let h = '';
  if (S.fatal) h += `<div class="err">${esc(S.fatal)}</div>`;
  if (S.mode === 'device' && S.demo) {
    h += `<div class="banner wrap"><span><b>Example data.</b> Nothing here is yours or saved.</span>
      <span class="banner-acts"><label class="btn small" for="restore-file">Restore backup</label><button class="btn small primary" data-act="start">Start my ledger</button></span></div>`;
  }
  if (inboxOn()) {
    const ib = S.inbox, n = ib.pending.length;
    if (n && !S.imp.fromInbox) h += S.tab === 'budget' || S.tab === 'cards' ? '' : `<div class="banner"><span><b>${n} payment${n === 1 ? '' : 's'} to check</b></span><button class="btn small primary" data-act="ib-review">Review</button></div>`;
    else if (ib.error === 'key') h += `<div class="banner plain"><span>Payments from email stopped: the Google script doesn't have this phone's key.</span><button class="btn small" data-act="settings">Fix</button></div>`;
  }
  $('#banner').innerHTML = h;
}
function renderTabs() {
  const t = [['stats', 'Stats'], ['ledger', 'Ledger'], ['import', 'Scan'], ['budget', 'Budget'], ['cards', 'Cards']].filter(([id]) => id !== 'budget' || !st() || atLeast('budget'));
  $('#tabs').innerHTML = t.map(([id, l]) => id === 'import'
    ? `<button class="tab scan${S.tab === id ? ' on' : ''}" data-act="tab" data-tab="${id}" aria-current="${S.tab === id ? 'page' : 'false'}"><span class="disc">${ICON.scan}${inboxOn() && S.inbox.pending.length ? `<b class="bdg" aria-label="${S.inbox.pending.length} to check">${S.inbox.pending.length}</b>` : ''}</span>${l}</button>`
    : `<button class="tab${S.tab === id ? ' on' : ''}" data-act="tab" data-tab="${id}" aria-current="${S.tab === id ? 'page' : 'false'}">${ICON[id]}${l}</button>`).join('');
  $('#fab').hidden = !st() || (S.tab === 'import' && S.imp.status === 'review');
}
function render() {
  if (S.tab === 'budget' && st() && !atLeast('budget')) S.tab = 'ledger';
  if (S.tab !== 'ledger') { S.q = ''; S.find = false; }
  renderTop(); renderBanner(); renderTabs();
  const v = $('#view');
  if (!st()) { v.innerHTML = '<div class="loading">Loading your ledger…</div>'; return; }
  v.innerHTML = S.tab === 'ledger' ? vLedger() : S.tab === 'stats' ? vStats() : S.tab === 'budget' ? vBudget() : S.tab === 'cards' ? vCards() : vImport();
}
function onData() {
  if (S.tab === 'import' && S.imp.status !== 'idle') { renderBanner(); return; }
  if (S.tab === 'budget') { renderBanner(); return; }
  render();
}

/* ---------- getting set up ----------
   A short checklist on the Ledger for your level. Each step ticks itself off from what's in the app,
   and tapping one takes you there. Optional steps can be left. Hide puts it away for good. */
function setupSteps() {
  const steps = [
    { id: 'cards', t: 'Add your cards', h: 'Each card with its last 4 digits, so emails and screenshots land on the right one.', done: accts().length > 0 },
    { id: 'email', t: 'Bring in bank alert emails', h: 'DBS, PayLah! and Citi payments then arrive on their own. A one-time setup of about 10 minutes.', done: inboxOn(), rec: true },
    { id: 'first', t: 'Add your first transactions', h: "Review what came in from your emails, or screenshot your bank app's list and add it in Scan. Or tap + to add one by hand.", done: allTx().some(t => t.type !== 'adj') }];
  if (atLeast('budget')) steps.push({ id: 'budgets', t: 'Set monthly budgets', h: 'A monthly amount per category. Stats turns it into what you can spend each day.', done: budgetCats().length > 0 });
  if (atLeast('plan')) {
    steps.push({ id: 'income', t: 'Set your expected income', h: "Your savings target is what's left after your budgets, and Stats projects what you'll save.", done: incomeOn(thisYm()) > 0 });
    steps.push({ id: 'balances', t: 'Add your balances', h: "Copy each card's balance from your bank app, so your totals always match.", done: Object.keys(balances()).length > 0, opt: true });
  }
  return steps;
}
function setupCard() {
  // Only for ledgers started with a level (or after changing it), not ones already in use before levels.
  if (S.demo || !st() || !st().level || st().setupHidden) return '';
  const steps = setupSteps(), left = steps.filter(x => !x.done);
  if (!left.length) return '';
  const req = steps.filter(x => !x.opt), reqDone = req.every(x => x.done), next = left[0];
  return `<section class="setup"><div class="setup-h"><b>${reqDone ? "You're set up" : 'Get set up'}</b><span class="muted">${steps.filter(x => x.done).length} of ${steps.length} done</span><button class="btn ghost small" data-act="setup-hide">Hide</button></div>
    ${steps.map(x => `<button class="setup-row${x.done ? ' done' : ''}" data-act="setup-go" data-id="${x.id}"${x.done ? ' disabled' : ''}>
      <span class="setup-ck" aria-hidden="true">${x.done ? ICON.ok : ''}</span>
      <span class="setup-tx"><span class="setup-t">${esc(x.t)}${x.opt && !x.done ? '<span class="setup-opt">Optional</span>' : x.rec && !x.done ? '<span class="setup-opt rec">Recommended</span>' : ''}</span>${x === next ? `<span class="setup-hint">${esc(x.h)}</span>` : ''}</span>
      ${x.done ? '' : CHEV}</button>`).join('')}
    <p class="setup-foot">${esc(LEVEL_INFO[level()].name)}. <button class="lnk" data-act="setup-level">Go deeper or simpler</button></p></section>`;
}
function setupGo(id) {
  if (id === 'cards') { S.tab = 'cards'; render(); if (!accts().length) openSheet({ kind: 'card', id: null, first: true }); return; }
  if (id === 'first') { S.tab = 'import'; render(); window.scrollTo(0, 0); return; }
  if (id === 'budgets' || id === 'income') {
    S.tab = 'budget'; S.bgtFrom = null; render(); window.scrollTo(0, 0);
    if (id === 'income') { const f = $('#s-inc'); if (f) { f.scrollIntoView({ block: 'center' }); f.focus(); } }
    return;
  }
  if (id === 'balances') { S.tab = 'cards'; render(); window.scrollTo(0, 0); return; }
  if (id === 'email') { openSheet({ kind: 'settings' }); const sec = $('#ib-sec'); if (sec) sec.scrollIntoView({ block: 'start' }); }
}

/* ---------- views ---------- */
function txRow(t) {
        const k = kindOf(t), open = `<button class="tx" data-act="edit-tx" data-id="${esc(t.id)}" data-ym="${esc(ymOf(t.d))}">`;
        if (k === 'xfer') return `${open}<span class="tx-cat" aria-hidden="true">${catIcon('xfer')}</span>
          <span class="tx-main"><span class="tx-m">${esc(t.m || 'Transfer')}</span><span class="tx-acc">${esc(accShort(t.acc))} → ${esc(accShort(t.to))}${whenTag(t)}</span></span>
          <span class="tx-amt xfer">${money(t.amt)}</span></button>`;
        if (k === 'back') return `${open}<span class="tx-cat" aria-hidden="true">${catIcon('back')}</span>
          <span class="tx-main"><span class="tx-m">${esc(t.m || owerName(t.by) + ' paid back')}</span><span class="tx-acc">${esc(owerName(t.by))} → ${esc(accShort(t.acc))}${paidFor(t)}${whenTag(t)}</span></span>
          <span class="tx-amt back">+${money(t.amt)}</span></button>`;
        if (k === 'adj') { const a = accById(t.acc); return `${open}<span class="tx-cat" aria-hidden="true">${catIcon('adj')}</span>
          <span class="tx-main"><span class="tx-m">${esc(t.m || 'Balance correction')}</span><span class="tx-acc">${esc(accShort(t.acc))} · ${isLiab(a) ? 'owed' : 'balance'} ${money(shown(a, t.bal))}</span></span>
          <span class="tx-amt adj">${esc(adjText(t))}</span></button>`; }
        return `<button class="tx" data-act="edit-tx" data-id="${esc(t.id)}" data-ym="${esc(ymOf(t.d))}">
          <span class="tx-cat" aria-hidden="true">${catIcon(t.cat)}</span>
          <span class="tx-main"><span class="tx-m">${esc(t.m || catName(t.cat))}</span><span class="tx-acc">${owedOf(t) ? `<span class="tx-ow">${esc(owerName(t.owed.by))} owe${t.owed.by === 'work' ? 's' : ''} ${money(owedOf(t))}</span> · ` : ''}${esc(catName(t.cat))} · ${esc(accShort(t.acc))}${k === 'ref' ? ' · Refund' : ''}${whenTag(t)}</span></span>
          ${owedOf(t) ? owedAmt(t) : `<span class="tx-amt ${k}">${k === 'inc' ? '+' : ''}${money(k === 'ref' ? Math.abs(t.amt) : t.amt)}</span>`}
        </button>`;
}
const inFilter = t => (!S.filterAcc || t.acc === S.filterAcc || t.to === S.filterAcc) && (!S.filterCat || t.cat === S.filterCat);
// Two filter rows, always in view: cards, then categories, with search opening from the icon.
// The chosen chip moves next to "All" so it's always in view.
function filterRows(all) {
  const selFirst = (items, sel) => sel ? items.filter(x => x.id === sel).concat(items.filter(x => x.id !== sel)) : items;
  const accChips = selFirst(accts().map(a => ({ id: a.id, label: a.name })), S.filterAcc), used = {};
  all.forEach(t => { if ((t.type === 'exp' || t.type === 'inc') && (!S.filterAcc || t.acc === S.filterAcc)) used[t.cat] = 1; });
  if (S.filterCat) used[S.filterCat] = 1;
  // Categories with entries here, in your order from Settings.
  const known = cats().filter(c => c.id in used).map(c => ({ id: c.id, label: c.name })), orphan = Object.keys(used).filter(id => !catById(id)).map(id => ({ id, label: catName(id) }));
  const catChips = selFirst(known.concat(orphan), S.filterCat);
  const chip = (act, id, on, label) => `<button class="chip${on ? ' on' : ''}" data-act="${act}" data-id="${esc(id)}" aria-pressed="${on}">${esc(label)}</button>`;
  return `<div class="f-top">${S.find ? '' : `<button class="find-b" data-act="find-open" aria-label="Search">${FIND_SVG}</button>`}<div class="chips" role="group" aria-label="Filter by card">${chip('filter-acc', '', !S.filterAcc, 'All cards')}${accChips.map(c => chip('filter-acc', c.id, S.filterAcc === c.id, c.label)).join('')}</div></div>`
    + (catChips.length ? `<div class="chips" role="group" aria-label="Filter by category">${chip('filter-cat', '', !S.filterCat, 'All categories')}${catChips.map(c => chip('filter-cat', c.id, S.filterCat === c.id, c.label)).join('')}</div>` : '');
}
function vLedger() { return (S.find ? searchBox() : '') + `<div id="l-body">${ledgerBody()}</div>`; }
function vMonth() {
  const all = monthTx(S.month);
  const list = all.filter(inFilter)
    .sort((a, b) => b.d.localeCompare(a.d) || (b.t || 0) - (a.t || 0));
  // Spent counts the monthly budget's categories, unless you're looking at one category.
  const tt = totals(list.filter(t => S.filterCat || !isOutside(t.cat)));
  const spec = S.filterCat ? 0 : round2(list.reduce((n, t) => n + (t.type === 'exp' && isOutside(t.cat) ? spendAmt(t) : 0), 0));
  const bCats = budgetCats(S.month);
  const budgetTotal = bCats.reduce((s, c) => s + c.budget, 0);
  const sp = spendByCat(S.month);
  const left = budgetTotal - bCats.reduce((s, c) => s + (sp[c.id] || 0), 0);
  let h = setupCard() + `<div class="summary">
    <div class="fig"><div class="k">Spent</div><div class="v">${money(tt.spent)}</div></div>
    <div class="fig"><div class="k">Income</div><div class="v good">${money(tt.income)}</div></div>
    ${budgetTotal || atLeast('budget') ? `<div class="fig"><div class="k">Budget left</div><div class="v ${budgetTotal ? (left < 0 ? 'bad' : '') : ''}">${budgetTotal ? money(left) : '—'}</div></div>`
      : (() => { const nowYm = ymOf(todayISO()), d = S.month === nowYm ? +todayISO().slice(8, 10) : S.month < nowYm ? daysIn(S.month) : 0; return `<div class="fig"><div class="k">Per day</div><div class="v">${d ? money(tt.spent / d) : '—'}</div></div>`; })()}
  </div>${spec > 0.004 ? `<button class="sum-note sum-sp" data-act="sp-sheet" data-y="${esc(S.month.slice(0, 4))}" data-ym="${esc(S.month)}" data-scope="month">Plus <span class="num">${money(spec)}</span> ${SP_NAME}${CHEV}</button>` : ''}`;
  h += filterRows(all);
  if (!list.length) {
    return h + `<div class="empty"><b>Nothing in ${esc(monthLabel(S.month))} yet</b>Scan a statement, or add one with the + button.</div>`;
  }
  const groups = [];
  list.forEach(t => { const g = groups[groups.length - 1]; if (g && g.d === t.d) g.items.push(t); else groups.push({ d: t.d, items: [t] }); });
  h += groups.map(g => {
    const dayNet = g.items.reduce((s, t) => s + spendAmt(t), 0);
    return `<section class="day" id="day-${esc(g.d)}"><div class="day-h"><span>${esc(dayLabel(g.d))}</span><span class="num">${money(dayNet)}</span></div>
      ${g.items.map(txRow).join('')}</section>`;
  }).join('');
  return h;
}

/* ---------- stats ----------
   Stats answers, in this order: how much can I still spend a day this month, will I hit my
   savings target, which categories are off, and (on tap) when the spending happened and how the
   month compares with the ones before. Every amount here is in whole dollars. */
const CHEV = '<svg class="chev" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M9 6l6 6-6 6"/></svg>';
const monthName = ym => new Date(ym + '-01T00:00:00').toLocaleDateString('en-SG', { month: 'long' });
function vStats() {
  moneyDp = 0;
  try { const P = monthPlan(S.month); return wrCard() + heroSection(P) + spendingSection(P) + spStats(S.month) + (atLeast('plan') ? savingsSection(S.month) : ''); }
  finally { moneyDp = null; }
}
// Where a month stands against its budget. Daily categories are paced evenly through the month.
// Monthly bills count once they land, up to their budget, and anything over comes out of what's
// left for daily spending.
function monthPlan(ym) {
  const today = todayISO(), nowYm = ymOf(today), sp = spendByCat(ym);
  const isNow = ym === nowYm, past = ym < nowYm, future = ym > nowYm, days = daysIn(ym);
  const day = isNow ? +today.slice(8, 10) : past ? days : 0, frac = elapsedFrac(ym);
  const withB = budgetCats(ym), daily = withB.filter(c => !isMonthly(c)), monthly = withB.filter(isMonthly);
  const v = c => sp[c.id] || 0, sum = (list, f) => list.reduce((n, c) => n + f(c), 0);
  const dB = sum(daily, c => c.budget), dSp = sum(daily, v);
  const totalB = sum(withB, c => c.budget), spentB = sum(withB, v);
  const mOver = sum(monthly, c => Math.max(0, v(c) - c.budget));
  const paceTo = c => shareFrom(c, ym, 1, day);
  const plan = sum(daily, paceTo) + sum(monthly, c => Math.min(v(c), c.budget));
  const daysLeft = isNow ? days - day + 1 : 0;
  const todaySp = isNow ? spentOn(ym, today, new Set(daily.map(c => c.id))) : 0;
  const unb = Object.keys(sp).filter(id => Math.abs(sp[id]) > 0.004 && !isOutside(id) && !withB.some(c => c.id === id)).sort((a, b) => sp[b] - sp[a]);
  return {
    ym, isNow, past, future, days, day, frac, daysLeft, onLeft: isNow ? onDays(ym, day, days) : 0, off: isNow && isOff(today), sp, withB, daily, monthly,
    dB, totalB, spentB, plan, mOver, todaySp, paceTo, allow: allowIn(planOn(ym)),
    // A day's share counts today in full, so it's worked out from spending before today: it holds
    // steady through the day and equals the plan when you're on pace.
    perDay: daysLeft && dB > 0 ? dayLimit(today).limit : null,
    todayInfo: daysLeft && dB > 0 ? dayLimit(today) : null,
    status: totalB && !future ? budgetStatus(spentB, totalB, past ? 1 : 0, plan) : null,
    due: past ? [] : monthly.filter(c => v(c) <= 0.004),
    overBills: monthly.filter(c => v(c) > c.budget + 0.004),
    proj: isNow && totalB ? projectMonth(ym) : null,
    unb
  };
}
// What daily categories can spend on a given day: what was left of their budgets at the start of that
// day, less any monthly bills already over budget, shared over the days left including that one in
// line with each day's budget, and never more than that day's budget (an even split of the month, or the
// weekday or weekend amount). Spending
// less early on doesn't raise later days' limits. Making up for overspending never takes it below half
// the daily budget, so it stays realistic. What that leaves unmade comes out of the month's savings.
// Also what they spent that day. With fresh, bills paid that day don't count yet, so it's how the day started.
const ALLOW_FLOOR = 0.5;
function dayLimit(iso, fresh) {
  const ym = ymOf(iso), d = +iso.slice(8, 10), b = budgetCats(ym), daily = b.filter(c => !isMonthly(c)), monthly = b.filter(isMonthly);
  const dB = daily.reduce((n, c) => n + c.budget, 0);
  if (!(dB > 0)) return null;
  const dIds = new Set(daily.map(c => c.id)), mSp = {};
  let before = 0, on = 0;
  monthTx(ym).forEach(t => {
    if (t.type !== 'exp') return;
    const a = spendAmt(t);
    if (dIds.has(t.cat)) { if (t.d < iso) before += a; else if (t.d === iso) on += a; }
    else if (t.d < iso || (t.d === iso && !fresh)) mSp[t.cat] = (mSp[t.cat] || 0) + a;
  });
  const mOver = monthly.reduce((n, c) => n + Math.max(0, (mSp[c.id] || 0) - c.budget), 0), days = daysIn(ym);
  const span = (a, z) => daily.reduce((n, c) => n + shareFrom(c, ym, a, z), 0), base = daily.reduce((n, c) => n + dayShare(c, iso), 0);
  const rest = span(d, days), part = rest > 0 ? Math.max(0, dB - before - mOver) / rest : 1, k = Math.min(1, Math.max(ALLOW_FLOOR, part));
  return { off: isOff(iso), limit: base * k, k, floored: part < ALLOW_FLOOR - 0.0001, daily: base, dB, days, mOver, ahead: before > span(1, d - 1) + 0.5, overBills: monthly.filter(c => (mSp[c.id] || 0) > c.budget + 0.004), spent: round2(on) };
}
// Looking back from yesterday: days in a row that daily spending stayed within that day's allowance,
// and how many of the last seven did. Days off budget are skipped. Only days since the ledger's first entry count. The day-by-day
// calendar measures days against the fixed daily budget instead, on purpose.
function dailyStreak() {
  const first = allTx().reduce((m, t) => t.type === 'exp' && (!m || t.d < m) ? t.d : m, '');
  if (!first) return null;
  const base = new Date(todayISO() + 'T00:00:00');
  let streak = 0, run = true, week = 0, weekDays = 0, yesterday = null;
  for (let i = 1; i <= 90; i++) {
    const dt = new Date(base); dt.setDate(dt.getDate() - i);
    const iso = isoOf(dt);
    if (iso < first) break;
    if (isOff(iso)) continue;
    const x = dayLimit(iso);
    if (!x) break;
    const ok = x.spent <= x.limit + 0.5;
    if (i === 1) yesterday = x;
    if (i <= 7) { weekDays++; if (ok) week++; }
    if (run && ok) streak++; else run = false;
    if (!run && i >= 7) break;
  }
  return weekDays ? { streak, week, weekDays, yesterday } : null;
}
function cheerLine() {
  const k = dailyStreak();
  if (!k) return '';
  let head = '', sub = '';
  if (k.streak >= 2) { head = `${k.streak} days in a row`; sub = ' within your allowance'; }
  else if (k.streak === 1 && k.yesterday) { head = 'Good day yesterday'; sub = `You spent ${money(k.yesterday.spent)} of your ${money(k.yesterday.limit)} allowance.`; }
  else if (k.weekDays >= 4 && k.week >= Math.ceil(k.weekDays / 2)) { head = `${k.week} of the last ${k.weekDays} days`; sub = ' within your allowance'; }
  if (!head) return '';
  return `<div class="cheer"><span class="cheer-ic"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 3.2l2.4 5.5 6 .6-4.5 4 1.3 5.9L12 16.1l-5.2 3.1 1.3-5.9-4.5-4 6-.6z"/></svg></span><span class="cheer-tx"><b>${head}</b> <span>${sub}</span></span></div>`;
}
function spentOn(ym, iso, ids) {
  return round2(monthTx(ym).reduce((n, t) => n + (t.type === 'exp' && t.d === iso && ids.has(t.cat) ? spendAmt(t) : 0), 0));
}
// "For the next 19 days, today included." and the plan it compares with.
const daysPhrase = P => P.onLeft < P.daysLeft ? `on the ${P.onLeft} budget day${P.onLeft === 1 ? '' : 's'} left, today included` : P.daysLeft === 1 ? `for today, the last day of ${esc(monthName(P.ym))}` : `for the next ${P.daysLeft} days, today included`;
const listNames = a => a.length < 2 ? a.join('') : a.slice(0, -1).join(', ') + ' and ' + a[a.length - 1];
// An expense someone owes you part of: your share leads, with the full charge dimmed under it, so a
// day's amounts add up to its total. Owed in full, none of it is your spending, so it's dimmed like a
// transfer.
const owedAmt = t => spendAmt(t) < 0.005 ? `<span class="tx-amt xfer">${money(t.amt)}</span>`
  : `<span class="tx-amt">${money(spendAmt(t))}<small class="tx-of">of ${money(t.amt)}</small></span>`;
const pillOf = x => x ? `<span class="pill ${x.k}">${x.icon || ''}${esc(x.label)}</span>` : '';
// A category against its own budget: one status, in words, the same for daily and monthly ones.
// Monthly bills aren't paced, so they stay on track until they go over budget. In an ongoing month a daily one is
// measured against today's plan, also once its budget is used up.
function catState(c, P) {
  const v = P.sp[c.id] || 0, left = c.budget - v, paced = !isMonthly(c) && P.isNow, plan = paced ? P.paceTo(c) : 0;
  if (v > c.budget + 0.004) return { k: 'bad', icon: ICON.over, label: 'Over', text: paced ? `${money(v - plan)} over plan` : `${money(v - c.budget)} over`, long: `${money(v - c.budget)} over budget${paced && P.frac < 1 ? ` and ${money(v - plan)} over today's plan` : ''}` };
  if (paced && v > plan + 0.004) return { k: 'warn', icon: ICON.warn, label: 'At risk', text: `${money(v - plan)} over plan`, long: `${money(v - plan)} over today's plan` };
  // On track this month: how far under today's plan, the same measure as "over plan".
  if (paced) return { k: 'good', icon: ICON.ok, label: 'On track', text: plan - v < 0.5 ? 'On plan' : `${money(plan - v)} under plan`, long: plan - v < 0.5 ? 'Right on today\'s plan' : `${money(plan - v)} under today's plan` };
  return { k: 'good', icon: ICON.ok, label: P.past ? 'Within budget' : 'On track', text: `${money(left)} ${P.past ? 'under' : 'left'}` };
}
// The gap between spending and today's plan, for the whole budget, also once it's all used up. It stays that way to
// the end of the month's last day. Only a finished month is over or under budget.
function gapText(P) {
  const x = P.status;
  if (!x) return P.spentB > P.totalB + 0.004 ? `<span class="t-bad">${money(P.spentB - P.totalB)} over budget</span>` : `${money(P.totalB - P.spentB)} left`;
  if (x.k === 'bad') return `<span class="t-bad">${P.isNow ? `${money(x.ahead)} over today's plan` : `${money(x.over)} over budget`}</span>`;
  if (x.k === 'warn') return `<span class="t-warn">${money(x.ahead)} over today's plan</span>`;
  return `<span class="t-good">${P.isNow ? `${money(x.under)} under today's plan` : `${money(P.totalB - P.spentB)} under budget`}</span>`;
}
// Where the month's budgeted spending is likely to end, against the budget.
const endGap = (end, budget) => { const d = end - budget; return Math.abs(d) < 0.5 ? 'on budget' : `${money(Math.abs(d))} ${d > 0 ? 'over' : 'under'} budget`; };
// The big figure for a month without a daily allowance: what's left, or how far over it is.
const leftBig = P => { const d = P.spentB - P.totalB, over = d > 0.004; return `<div class="hero-big${over ? ' t-bad' : ''}"><span class="num">${money(Math.abs(d))}</span><small>${over ? 'over budget' : 'left'}</small></div>`; };
// Today's budget next to the other kind of day's, when weekdays and weekends differ.
function otherDays(I, a, names) {
  const we = weekday(todayISO()), end = we === 0 || we === 6 || (we === 5 && a.from !== 6);
  return `Today's budget is <span class="num">${money(I.daily)}</span> for ${names}. ${allowDays(a)[end ? 0 : 1]}, it's <span class="num">${money(I.daily + (end ? a.wd - a.we : a.we - a.wd))}</span>.`;
}
function heroSection(P) {
  const ym = P.ym, mName = monthName(ym), today = P.isNow && P.perDay !== null;
  let h = `<section class="sec hero">`;
  if (today && P.off) {
    h += `<div class="hero-top"><span class="hero-k">Day ${P.day} of ${P.days}</span></div><div class="hero-big off-big">Day off budget</div>
      <p class="hero-sub">${P.todaySp > 0.004 ? `<span class="num">${money(P.todaySp)}</span> of everyday spending today counts toward the rest of ${esc(mName)}.` : 'No everyday spending today.'}</p>
      ${cheerLine()}
      <div class="hero-month"><div class="hero-top"><span class="hero-k">This month</span>${pillOf(P.status)}</div>`;
  } else if (today) {
    // Today: what daily categories can spend, what they've spent so far, and a cheer for recent days.
    const lim = P.perDay, sp = P.todaySp, over = sp > lim + 0.004;
    const pct = lim > 0.004 ? Math.min(100, sp / lim * 100) : sp > 0.004 ? 100 : 0;
    h += `<span class="ib-t">${iBtn('today')}</span>` + levelHtml({ over, left: lim > 0.004 ? 1 - sp / lim : 0, cur: cur(), big: Math.round(Math.abs(lim - sp)).toLocaleString('en-SG'), day: `Day ${P.day} of ${P.days}`, of: over ? `${money(sp)} spent of ${money(lim)} allowance` : `of ${money(lim)} allowance`, spent: over ? '' : sp > 0.004 ? `${money(sp)} spent` : 'Nothing spent yet' });
    h += `
      ${info('today', `<p class="hero-note">${(() => {
        // Where the figure comes from, in plain words.
        const I = P.todayInfo, names = esc(listNames(P.daily.map(c => c.name)));
        const A = P.allow;
        const base = !A || !P.daily.some(c => c.id === A.cat) ? `Your daily budget is <span class="num">${money(I.daily)}</span> for ${names}.` : otherDays(I, A, names);
        if (lim >= I.daily - 0.5) return base;
        const why = listNames([I.ahead ? 'spending above plan' : '', I.overBills.length ? `${esc(listNames(I.overBills.map(c => c.name)))} going over budget` : ''].filter(Boolean)) || 'spending earlier this month';
        // What keeping to it is worth: tomorrow's projection counts today at what was spent, not the daily budget.
        const keep = !over && atLeast('plan') && savingsSince() ? ` Keep to it and projected savings go up <span class="num">${money(I.daily - lim)}</span> by tomorrow.` : '';
        return base + (lim < 0.5 ? ` There's no allowance left this month, after ${why}.` : I.floored ? ` Today's allowance is half ${A ? "today's budget" : 'that'}, the lowest it goes, to make up for ${why}.` : ` Today's allowance is lower to make up for ${why}.`) + keep;
      })()}</p>`)}
      ${cheerLine()}
      <div class="hero-month"><div class="hero-top"><span class="hero-k">This month</span>${pillOf(P.status)}</div>`;
  } else {
    h += `<div class="hero-top"><span class="hero-k">${P.isNow ? `Day ${P.day} of ${P.days}` : esc(mName) + wrStamp(ym)}</span>${P.future && P.totalB ? '<span class="pill idle">Not started</span>' : pillOf(P.status)}</div>`;
  }
  if (!P.totalB) {
    const total = Object.keys(P.sp).reduce((n, id) => n + (isOutside(id) ? 0 : P.sp[id]), 0);
    h += `<div class="hero-big"><span class="num">${money(total)}</span><small>spent</small></div>
      ${budgetFull(ym).length ? `<p class="hero-sub">Every day in ${esc(mName)} is off budget.</p>` : atLeast('budget') ? `<p class="hero-sub">Set monthly budgets to see whether you're on track and how much you can spend a day.</p>
      <button class="btn small" data-act="tab" data-tab="budget" style="margin-top:12px">Set budgets</button>`
      : `<p class="hero-sub">Want to know how much you can spend each day? Add a budget whenever you're ready.</p>
      <button class="btn small" data-act="setup-level" style="margin-top:12px">Try a budget</button>`}`;
    return h + heroLinks(ym) + `</section>`;
  }
  if (today) {
    // the month's bar follows below
  } else if (P.isNow) {
    h += `${leftBig(P)}
      <p class="hero-sub">Of your <span class="num">${money(P.totalB)}</span> budget for ${esc(mName)}.</p>`;
  } else if (P.past) {
    const d = P.spentB - P.totalB;
    h += `<div class="hero-big${d > 0.004 ? ' t-bad' : ''}"><span class="num">${money(Math.abs(d))}</span><small>${d > 0.004 ? 'over budget' : 'under budget'}</small></div>`;
  } else {
    h += `${leftBig(P)}
      <p class="hero-sub">Of your <span class="num">${money(P.totalB)}</span> budget.${P.spentB > 0.004 ? ` <span class="num">${money(P.spentB)}</span> already booked.` : ''}</p>`;
  }
  // One bar for the whole budget, filled to what's spent. Past the budget, the bar's full width becomes
  // the amount spent and a marker shows where the budget is.
  // The other marker is where spending would be today if it followed the plan. It drops out when the
  // two would overlap.
  const full = Math.max(P.totalB, P.spentB), at = n => Math.max(0, Math.min(100, n / full * 100));
  const pct = at(P.spentB), bk = full > P.totalB + 0.5 ? at(P.totalB) : null, mk0 = at(P.plan);
  const mk = P.isNow && mk0 > 0 && mk0 < 100 && (bk === null || bk - mk0 >= 13) ? mk0 : null;
  const fk = P.status ? P.status.k : P.past && P.spentB > P.totalB + 0.004 ? 'bad' : 'idle';
  const lab = (x, t) => x === null ? '' : `<span class="hbar-lab" style="left:${Math.min(92, Math.max(8, x)).toFixed(1)}%">${t}</span>`;
  const tick = (x, cls) => x === null ? '' : `<div class="tick${cls}" style="left:${x.toFixed(1)}%"></div>`;
  h += `<div class="hbar${mk !== null || bk !== null ? ' marked' : ''}">${lab(mk, 'Today')}${lab(bk, 'Budget')}
      <div class="track lg"><div class="fill ${fk}" style="width:${pct.toFixed(1)}%"></div>${tick(mk, '')}${tick(bk, ' bgt')}</div></div>
    ${P.future ? '' : `<div class="bar-sub"><span class="num">${money(P.spentB)} of ${money(P.totalB)}</span><span>${P.past ? `${Math.round(P.spentB / P.totalB * 100)}% of budget` : gapText(P)}</span></div>`}`;
  const notes = [];
  if (P.isNow && P.overBills.length) notes.push(`${esc(listNames(P.overBills.map(c => c.name)))} ${P.overBills.length > 1 ? 'are' : 'is'} <span class="num">${money(P.overBills.reduce((n, c) => n + P.sp[c.id] - c.budget, 0))}</span> over budget, so there's less for daily spending.`);
  if (!P.past && P.due.length) notes.push(P.due.length > 3 ? `Still to come: <span class="num">${money(P.due.reduce((n, c) => n + c.budget, 0))}</span> in ${P.due.length} monthly bills.`
    : `Still to come: ${P.due.map(c => `${esc(c.name)} <span class="num">${money(c.budget)}</span>`).join(', ')}.`);
  if (notes.length) h += notes.map(n => `<p class="hero-note">${n}</p>`).join('');
  if (today) h += `</div>`;
  return h + heroLinks(ym) + `</section>`;
}
// Savings for the month in one line, then the way into the day by day and the trend.
function heroLinks(ym) {
  let save = '';
  const since = atLeast('plan') && savingsSince(), nowYm = ymOf(todayISO());
  if (since && since <= ym) {
    const proj = ym >= nowYm, saved = (proj ? projectMonth(ym) : monthFlow(ym)).gross, target = saveTarget(ym);
    const verb = proj ? (saved >= 0 ? 'Projected gross savings' : 'Projected gross shortfall') : (saved >= 0 ? 'Gross savings' : 'Gross shortfall');
    const cls = saved < 0 ? 't-bad' : target && saved >= target - 0.004 ? 't-good' : '';
    const d = ym === nowYm ? projDelta() : null;
    save = `<button class="hero-link" data-act="goto-savings"><span>${verb} <b class="num ${cls}">${money(Math.abs(saved))}</b>${d !== null && Math.abs(d) >= 0.5 ? ` <span class="dl ${d > 0 ? 'up' : 'down'}" title="Yesterday ${d > 0 ? 'added' : 'took off'} ${money(Math.abs(d))}">${d > 0 ? '▲' : '▼'}${money(Math.abs(d))}</span>` : ''}</span>${CHEV}</button>`;
  }
  return `<div class="hero-links">${save}${daysFold(monthPlan(ym))}</div>`;
}
function spendingSection(P) {
  const byCard = S.statsBy === 'acc';
  const seg = `<div class="seg" role="group" aria-label="Show spending by"><button class="${byCard ? '' : 'on'}" data-act="stats-by" data-by="cat" aria-pressed="${!byCard}">Category</button><button class="${byCard ? 'on' : ''}" data-act="stats-by" data-by="acc" aria-pressed="${byCard}">Card</button></div>`;
  let h = `<section class="sec" id="spending"><div class="sec-h"><h2>Spending</h2>${seg}</div>`;
  if (byCard) return h + cardRows(P.ym) + `</section>`;
  if (!P.withB.length && !P.unb.length) return h + `<p class="sv-note" style="margin:0">Nothing spent in ${esc(monthLabel(P.ym))} yet.</p></section>`;
  // In your category order (Settings), so each one is always in the same place.
  h += P.withB.map(c => {
    const v = P.sp[c.id] || 0, x = catState(c, P), mon = isMonthly(c);
    return `<button class="crow" data-act="stat-open" data-id="${esc(c.id)}" aria-label="${esc(c.name)}${mon ? ', monthly' : ''}: ${money(v)} of ${money(c.budget)}, ${esc(x.text)}">
      <i class="crow-ic" aria-hidden="true">${catIcon(c.id)}</i><span class="crow-top"><span class="crow-name">${esc(c.name)}</span><span class="crow-st ${x.k}">${esc(x.text)}</span></span>
      <span class="track"><span class="fill ${x.k}" style="width:${Math.min(100, Math.max(0, v / c.budget * 100)).toFixed(1)}%"></span>${!mon && P.isNow && P.frac < 1 ? `<span class="tick" style="left:${(P.paceTo(c) / c.budget * 100).toFixed(1)}%"></span>` : ''}</span>
      <span class="crow-amt num">${money(v)} of ${money(c.budget)}</span>${CHEV}</button>`;
  }).join('');
  if (P.unb.length) {
    if (P.withB.length) h += `<div class="crow-h">No budget</div>`;
    h += P.unb.map(id => `<button class="crow plain" data-act="stat-open" data-id="${esc(id)}"><span class="crow-top"><span class="crow-name">${esc(catName(id))}</span><span class="crow-st num">${money(P.sp[id])}</span></span>${CHEV}</button>`).join('');
  }
  return h + `</section>`;
}
function cardRows(ym) {
  const m = spendByAcc(ym);
  const rows = Object.entries(m).filter(([, v]) => v > 0.004).map(([id, v]) => ({ id, v })).sort((a, b) => b.v - a.v);
  const total = rows.reduce((s, r) => s + r.v, 0);
  if (!rows.length) return `<p class="sv-note" style="margin:0">No card spending in ${esc(monthLabel(ym))}.</p>`;
  return rows.map(r => {
    const share = Math.round(r.v / total * 100);
    return `<button class="crow" data-act="drill-acc" data-id="${esc(r.id)}" aria-label="${esc(accName(r.id))}: ${money(r.v)}, ${share}% of spending">
      <span class="crow-top"><span class="crow-name">${esc(accName(r.id))}</span><span class="crow-st num">${money(r.v)}</span></span>
      <span class="track"><span class="fill" style="width:${share}%"></span></span>
      <span class="crow-amt">${share}% of spending</span>${CHEV}</button>`;
  }).join('');
}

/* The detail sheet for the whole month ('all') or one category: its status, what's left a day,
   the month day by day, and the last six months. */
function statSheet(el, s) {
  moneyDp = 0;
  try { el.innerHTML = statSheetHtml(s.id); } finally { moneyDp = null; }
}
function statSheetHtml(id) {
  const ym = S.month, P = monthPlan(ym), all = id === 'all', c = all ? null : P.withB.find(x => x.id === id) || catById(id);
  const mName = monthName(ym), budgeted = !all && P.withB.some(x => x.id === id), mon = budgeted && isMonthly(c);
  const name = all ? (P.totalB ? `${mName} budget` : `${mName} spending`) : catName(id);
  const v = all ? P.spentB : P.sp[id] || 0;
  // Top: what's been spent against the budget, the status in words, and what's left a day.
  let pill = '', of = '', line = '', per = '';
  const tone = k => k === 'bad' ? 't-bad' : k === 'warn' ? 't-warn' : 't-good';
  if (all && P.totalB) {
    pill = P.future ? '<span class="pill idle">Not started</span>' : pillOf(P.status);
    of = `of <span class="sm-num">${money(P.totalB)}</span>`; line = gapText(P);
    if (P.off) per = 'Today is off budget.'; else if (P.perDay !== null) per = P.allow ? `<span class="num">${money(P.perDay)}</span> for today.` : P.perDay < 0.5 ? 'Nothing left for daily spending.' : `<span class="num">${money(P.perDay)}</span> a day ${daysPhrase(P)}.`;
  } else if (all) {
    of = 'spent'; line = 'No budgets set';
  } else if (budgeted) {
    const x = catState(c, P);
    pill = pillOf(x);
    of = `of <span class="sm-num">${money(c.budget)}</span>`; line = `<span class="${tone(x.k)}">${esc(x.long || x.text)}</span>`;
    if (P.off && !mon) per = 'Today is off budget.';
    else if (P.isNow && P.allow && P.allow.cat === id) {
      const t = todayISO(), before = v - spentOn(ym, t, new Set([id]));
      per = `<span class="num">${money(dayShare(c, t) * Math.min(1, Math.max(0, c.budget - before) / shareFrom(c, ym, P.day, P.days)))}</span> for today.`;
    } else if (!mon && P.isNow) {
      const before = v - spentOn(ym, todayISO(), new Set([id])), left = Math.min((c.full || c.budget) / P.days, Math.max(0, c.budget - before) / P.onLeft);
      per = left < 0.5 ? `Nothing left ${P.daysLeft === 1 ? 'for today' : 'for the rest of the month'}.` : `<span class="num">${money(left)}</span> a day ${daysPhrase(P)}.`;
    } else if (mon) per = 'Paid monthly, so it has no daily budget.';
  } else {
    of = 'spent'; line = 'No budget set';
  }
  // Where it's likely to end, for the whole budget or a category that's paced through the month.
  const end = !P.proj ? null : all ? P.proj.budgeted : budgeted && !mon ? P.proj.ends[id] : null;
  if (end > 0) per += ` Likely to end the month at <span class="num">${money(end)}</span>, ${endGap(end, all ? P.totalB : c.budget)}.`;
  const shown = all && !P.totalB ? Object.keys(P.sp).reduce((n, k) => n + (isOutside(k) ? 0 : P.sp[k]), 0) : v;
  // Day by day. For the whole month that's daily categories only, so a monthly bill landing
  // doesn't read as a blowout. A category with a daily budget is measured against its share a day.
  const dailyIds = P.daily.length ? P.daily : P.withB;
  const calIds = all ? (P.totalB ? new Set(dailyIds.map(x => x.id)) : null) : new Set([id]);
  const calCats = all ? (P.totalB ? P.daily : []) : budgeted && !mon ? [c] : [];
  const cal = calendar(ym, calIds ? (k => calIds.has(k)) : (k => !isOutside(k)), calCats.length ? (iso => calCats.reduce((n, x) => n + dayShare(x, iso), 0)) : null, all ? 'all' : id);
  // Six months: the whole budget, or this category, against its budget line.
  // Each month is measured against the budget it had then.
  const tCats = m => { const b = budgetCats(m); return all ? (b.length ? b : P.withB) : b.filter(x => x.id === id); };
  const tr = trendChart(ym, !all ? ((k) => k === id) : P.totalB ? ((k, m) => tCats(m).some(x => x.id === k)) : (k => !isOutside(k)),
    m => all && (!P.totalB || !budgetCats(m).length) ? 0 : tCats(m).reduce((n, x) => n + x.budget, 0));
  const split = all && P.totalB && P.monthly.length && P.daily.length;
  return `<div class="grab"></div>
    <p class="st-k">${esc(monthLabel(ym))}</p>
    <div class="st-head"><h2>${esc(name)}${mon ? '<span class="bar-tag">Monthly</span>' : ''}</h2>${pill}</div>
    <div class="hero-big st-big"><span class="num">${money(shown)}</span><small>${of}</small></div>
    <p class="st-sub">${line}.${per ? ' ' + per : ''}</p>
    <div class="st-sec"><div class="sec-h"><h3>Day by day</h3>${split ? '<span class="sec-r">Daily categories</span>' : ''}</div>${cal}</div>
    <div class="st-sec"><div class="sec-h"><h3>Last six months</h3>${split ? '<span class="sec-r">Whole budget</span>' : ''}</div>${tr}</div>
    <div class="sheet-actions st-acts"><button class="btn" data-act="stat-ledger" data-id="${esc(id)}">See transactions</button><button class="btn primary" data-act="close-sheet">Done</button></div>`;
}
// The month as a calendar of each day's spending. With a budget for each day (budgetFor), days above it are
// shaded by how far above: up to 25%, 75%, 150%, and beyond.
function calendar(ym, inSel, budgetFor, cid) {
  const days = daysIn(ym), nowYm = ymOf(todayISO());
  const upto = ym < nowYm ? days : ym > nowYm ? 0 : new Date().getDate();
  const byDay = new Array(days + 1).fill(0);
  monthTx(ym).forEach(t => { if (t.type === 'exp' && inSel(t.cat)) byDay[+t.d.slice(8, 10)] += spendAmt(t); });
  const paced = !!budgetFor, offAt = iso => paced && isOff(iso), day1 = Array.from({ length: days }, (_, i) => ym + '-' + pad(i + 1)).find(iso => !offAt(iso)), first = paced && day1 ? budgetFor(day1) : 0, on = paced ? onDays(ym, 1, upto) : upto;
  let same = true;
  let overDays = 0;
  const lead = (new Date(ym + '-01T00:00:00').getDay() + 6) % 7;
  const short = x => x >= 9999.5 ? Math.round(x / 1000) + 'k' : Math.round(x).toLocaleString('en-SG');
  let cells = '';
  for (let k = 0; k < lead; k++) cells += '<span class="cal-d blank"></span>';
  for (let d = 1; d <= days; d++) {
    const x = round2(byDay[d]), iso = ym + '-' + pad(d), fut = d > upto, off = offAt(iso), allow = paced ? budgetFor(iso) : 0, over = paced && !off && !fut && x > allow + 0.004;
    if (over) overDays++;
    if (!off && Math.abs(allow - first) > 0.004) same = false;
    const ratio = paced ? x / allow : 0;
    const heat = ratio <= 1.25 ? 'h1' : ratio <= 1.75 ? 'h2' : ratio <= 2.5 ? 'h3' : 'h4';
    const cls = off ? 'off' + (fut ? ' fut' : '') : over ? 'over ' + heat : fut ? 'fut' : x > 0.004 ? 'in' : 'zero';
    const label = `${dayLabel(iso)}: ${x > 0.004 ? money(x) : 'no spending'}${over ? ', ' + money(x - allow) + ' above the daily budget' : ''}${off ? ', off budget' : ''}`;
    cells += `<button class="cal-d ${cls}${fut && x > 0.004 ? ' ahead' : ''}" data-act="drill-day" data-id="${esc(cid)}" data-d="${iso}" aria-label="${esc(label)}"${fut && x <= 0.004 ? ' disabled' : ''}>${paced && !off && !fut && !over ? `<i class="cal-l" style="height:${Math.max(0, (1 - ratio) * 100).toFixed(0)}%"></i>` : ''}<span class="cal-n">${d}</span><span class="cal-v">${x > 0.004 ? short(x) : ''}</span></button>`;
  }
  const note = !upto ? `${esc(monthName(ym))} hasn't started.`
    : paced && !on ? 'Every day so far is off budget.'
    : paced ? (overDays ? `Above ${same ? `the daily budget of <span class="num">${money(first)}</span>` : "that day's budget"} on <b>${overDays} of ${on}</b> ${on < upto ? 'budget ' : ''}day${on === 1 ? '' : 's'}. Darker days went further above it.` : `Within ${same ? `the daily budget of <span class="num">${money(first)}</span>` : "that day's budget"} every ${on < upto ? 'budget ' : ''}day${ym === nowYm ? ' so far' : ''}.`)
    : 'Tap a day to see what was spent.';
  return `<div class="cal">${['M', 'T', 'W', 'T', 'F', 'S', 'S'].map(w => `<span class="cal-w">${w}</span>`).join('')}${cells}</div><p class="st-note">${note}</p>`;
}
// Six months up to this one. Each bar has a mark at that month's budget, and what was spent is under the month.
// inSel(cat, month) picks what counts, budgetOf(month) is what it's measured against.
function trendChart(ym, inSel, budgetOf) {
  const months = []; for (let k = -5; k <= 0; k++) months.push(addMonths(ym, k));
  const vals = months.map(m => { const sp = spendByCat(m); return Object.keys(sp).reduce((n, k) => n + (inSel(k, m) ? sp[k] : 0), 0); });
  const buds = months.map(budgetOf), max = Math.max(1, ...buds, ...vals), at = v => (Math.max(0, v) / max * 100).toFixed(1);
  const prev = vals.slice(0, 5).filter(x => x > 0.004), avg = prev.length ? prev.reduce((n, x) => n + x, 0) / prev.length : 0;
  return `<div class="trend">${months.map((m, i) => `<button class="tb${m === ym ? ' cur' : ''}${buds[i] && vals[i] > buds[i] + 0.004 ? ' over' : ''}" data-act="goto-month" data-ym="${m}" aria-label="${esc(monthLabel(m))}: ${money(vals[i])}${buds[i] ? ' of ' + money(buds[i]) : ''}">
      <span class="tb-bar" style="height:${at(vals[i])}%"></span>${buds[i] > 0 ? `<i class="tb-bud" style="bottom:${at(buds[i])}%"></i>` : ''}</button>`).join('')}</div>
    <div class="trend-labs">${months.map((m, i) => `<span class="${m === ym ? 'cur' : ''}">${esc(monthShort(m))}<b class="num">${vals[i] >= 0.5 ? Math.round(vals[i]).toLocaleString('en-SG') : '–'}</b></span>`).join('')}</div>
    <p class="st-note">${avg ? `Average before ${esc(monthName(ym))}: <span class="num">${money(avg)}</span> a month.` : ''}${buds.some(b => b > 0) ? ' Lines mark the budget.' : ''}</p>`;
}

// What you kept each month: income minus everything spent, outside-budget spending included.
// Transfers (card bills, moving money to savings or investments) don't count either way.
// Gross savings is income less everything except special spending (categories outside the monthly
// budget). Net savings takes special spending off too, so it matches your balances.
function monthFlow(ym) {
  let inc = 0, sp = 0, special = 0;
  monthTx(ym).forEach(t => { if (t.type === 'inc') inc += t.amt; else if (t.type === 'exp') { const a = spendAmt(t); sp += a; if (isOutside(t.cat)) special += a; } });
  return { ym, inc: round2(inc), sp: round2(sp), special: round2(special), gross: round2(inc - sp + special), saved: round2(inc - sp) };
}
// This month (or a future one) as it's likely to end. Income is what you expect or what's come in,
// whichever is more. This month, daily categories count together, the same way the daily allowance
// does: what they spent before today, today at your daily budget (or what they spent today, if more),
// and the daily budget for every day left (each category's monthly budget split over the month's
// days, adding up to your daily budget). So going over lowers the projection as you spend, and a
// day that ends under raises it from the next day. One category under and another over on the same
// day cancel out. Monthly bills count at their budget, or what's been paid if more. Future months
// count every budget in full. Spending in categories without a budget or outside it counts as it is.
function projectMonth(ym) {
  const f = monthFlow(ym), sp = spendByCat(ym), b = budgetCats(ym), exp = incomeOn(ym);
  const today = todayISO(), daily = b.filter(c => !isMonthly(c));
  let spend = 0, paced = null;
  const ends = {};
  if (ym === ymOf(today) && daily.length) {
    const days = daysIn(ym), dNow = +today.slice(8, 10), n = days - dNow + 1, above = [], A = allowOn(today);
    let beforeT = 0, onT = 0, d0T = 0, rest = 0, laterT = 0;
    daily.forEach(c => {
      const d0 = dayShare(c, today);
      let before = 0, on = 0, later = 0;
      monthTx(ym).forEach(t => { if (t.type === 'exp' && t.cat === c.id) { const a = spendAmt(t); if (t.d < today) before += a; else if (t.d === today) on += a; else later += a; } });
      // Days after today: the daily budget, or what's already dated for them if more.
      const r = Math.max(later, shareFrom(c, ym, dNow + 1, days));
      beforeT += before; onT += on; d0T += d0; rest += r; laterT += later;
      ends[c.id] = round2(before + Math.max(on, d0) + r);
      if (ends[c.id] > c.budget + 0.5) above.push(c);
    });
    const proj = beforeT + Math.max(onT, d0T) + rest, I = dayLimit(today), limit = I.limit;
    spend += proj;
    b.forEach(c => { if (isMonthly(c)) spend += Math.max(c.budget, sp[c.id] || 0); });
    // keepGain: how much more you'd save by keeping to the allowance every day left, rather than the daily budget.
    const keepGain = Math.max(0, proj - (beforeT + Math.max(onT, limit) + Math.max(laterT, I.k * daily.reduce((m, c) => m + shareFrom(c, ym, dNow + 1, days), 0))));
    paced = { varies: !!A, daily0: daily.reduce((n, c) => n + c.budget, 0) / onDays(ym, 1, days), above, overBills: b.filter(c => isMonthly(c) && (sp[c.id] || 0) > c.budget + 0.004), limit, keepGain };
  } else b.forEach(c => { spend += Math.max(c.budget, sp[c.id] || 0); });
  // Where the budgeted categories end up on their own, to compare with the month's budget.
  const budgeted = round2(spend);
  let special = 0;
  Object.keys(sp).forEach(id => { if (!b.some(c => c.id === id)) { spend += sp[id]; if (isOutside(id)) special += sp[id]; } });
  const inc = Math.max(f.inc, exp);
  return { inc: round2(inc), incExpected: exp > f.inc, sp: round2(spend), special: round2(special), gross: round2(inc - spend + special), saved: round2(inc - spend), actual: f, paced, budgeted, ends };
}
// Projected gross savings at the start of a given day this month, before anything dated that day: what
// was spent and earned before it, with the daily budget for that day and every day after.
function projectAtStart(iso) {
  const ym = ymOf(iso), b = budgetCats(ym), days = daysIn(ym), left = days - (+iso.slice(8, 10)) + 1, exp = incomeOn(ym);
  let inc = 0, spend = 0;
  const sp = {};
  monthTx(ym).forEach(t => {
    if (t.d >= iso) return;
    if (t.type === 'inc') inc += t.amt;
    else if (t.type === 'exp') sp[t.cat] = (sp[t.cat] || 0) + spendAmt(t);
  });
  b.forEach(c => { spend += isMonthly(c) ? Math.max(c.budget, sp[c.id] || 0) : (sp[c.id] || 0) + shareFrom(c, ym, days - left + 1, days); });
  Object.keys(sp).forEach(id => { if (!b.some(c => c.id === id) && !isOutside(id)) spend += sp[id]; });
  return Math.max(inc, exp) - spend;
}
// What yesterday did to this month's projection: the start of today against the start of yesterday,
// so today's spending doesn't blur it. For daily categories that's the daily budget less what they
// spent yesterday, plus any bill that went over budget or income that came in yesterday.
// Null on the 1st or without daily categories.
function projDelta() {
  const today = todayISO(), dt = new Date(today + 'T00:00:00'); dt.setDate(dt.getDate() - 1);
  const y = isoOf(dt);
  if (ymOf(y) !== ymOf(today) || !budgetCats().some(c => !isMonthly(c))) return null;
  return round2(projectAtStart(today) - projectAtStart(y));
}
const deltaTag = d => d === null ? '' : Math.abs(d) < 0.5 ? '<span class="dl">Yesterday: no change</span>' : `<span class="dl ${d > 0 ? 'up' : 'down'}">Yesterday: ${d > 0 ? '▲' : '▼'} ${money(Math.abs(d))}</span>`;
// Savings count from the first month with income recorded (or this month, once expected income is set).
function savingsSince() {
  const nowYm = ymOf(todayISO());
  let since = Object.keys(mo()).filter(m => monthTx(m).some(t => t.type === 'inc')).sort()[0];
  if (incomeOn(nowYm) > 0 && (!since || since > nowYm)) since = nowYm;
  return since;
}
function savingsSection(ym) {
  const target = saveTarget(ym);
  const nowYm = ymOf(todayISO()), ahead = ym >= nowYm, since = savingsSince();
  const head = `<section class="sec" id="savings"><div class="sec-h"><h2>Savings${since && since <= ym ? iBtn('sv') : ''}</h2>${target ? `<span class="sec-r">Target <span class="num">${money(target)}</span> a month</span>` : ''}</div><!--sv-->`;
  if (!since) {
    return head + `<p class="sv-note" style="margin-top:0">See how much you keep each month. Set your expected income in the Budget tab, and record your salary as <b>Income</b> when it comes in.</p>
      <div class="sheet-actions" style="margin-top:12px"><button class="btn small" data-act="tab" data-tab="budget">Set income and target</button><button class="btn small" data-act="new-income">Add income</button></div></section>`;
  }
  if (since > ym) return head + `<p class="sv-note" style="margin-top:0">No income recorded for ${esc(monthLabel(ym))}.</p></section>`;
  const mine = m => m >= nowYm ? projectMonth(m) : monthFlow(m);
  const cur = mine(ym), saved = cur.gross, hit = target && saved >= target - 0.004, spName = specialName();
  // Green on or above target. Short is amber while it's this month's projection (still fixable),
  // and red once a month has ended short, or whenever spending is more than income.
  const tone = !target ? '' : hit ? 'good' : saved < 0 || !ahead ? 'bad' : 'warn';
  let h = head + `<div class="sv-top"><div class="hero-big${saved < 0 ? ' t-bad' : ''}"><span class="num">${money(Math.abs(saved))}</span><small>${saved >= 0 ? 'gross savings' : 'gross shortfall'}${ahead ? ', projected' : ''}</small></div></div>`;
  if (target) {
    const fillPct = Math.max(0, Math.min(100, saved / target * 100));
    h += `<div class="track lg" style="margin-top:12px"><div class="fill ${tone}" style="width:${fillPct.toFixed(1)}%"></div></div>
      <div class="sv-cap"><span class="t-${tone}">${hit ? (saved - target > 0.5 ? `${money(saved - target)} above target` : 'On target') : `${money(target - saved)} short of target`}</span></div>`;
  }
  h += wiSlider(ym, cur);
  // How gross savings is worked out, then straight below it, what special spending takes off.
  const everyday = round2(cur.sp - cur.special);
  h = h.replace('<!--sv-->', () => info('sv', `<p class="sv-note">${ahead
    ? `${cur.incExpected ? 'Expected income' : 'Income'} <span class="num">${money(cur.inc)}</span> − projected spending <span class="num">${money(everyday)}</span> ${cur.paced && cur.paced.varies ? 'if you spend each day\'s budget from today' : cur.paced ? `if you spend your <span class="num">${money(cur.paced.daily0)}</span> daily budget` : budgetCats(ym).length ? 'if every budget is used up' : 'so far'}, before special spending.`
    : `Income <span class="num">${money(cur.inc)}</span> − spending <span class="num">${money(everyday)}</span>, before special spending.`}</p>`));
  // Net: what's left after special spending, the figure that matches your balances.
  h += `<div class="sv-split">${cur.special > 0.004
      ? `<button class="sv-sp" data-act="sp-sheet" data-y="${esc(ym.slice(0, 4))}" data-ym="${esc(ym)}" data-scope="month" aria-label="See ${esc(spName)} in ${esc(monthLabel(ym))}"><span>${esc(spName)}${ym === nowYm ? ' this month' : ''}</span><span class="num">−${money(cur.special)}</span>${CHEV}</button>`
      : `<div><span>${esc(spName)}${ym === nowYm ? ' this month' : ''}</span><span class="num">${money(0)}</span></div>`}
    <div class="net"><span>Net savings${ahead ? ', projected' : ''}</span><span class="num">${money(cur.saved)}</span></div></div>`;
  // Last six months, this one projected.
  const months = []; for (let k = -5; k <= 0; k++) { const m = addMonths(ym, k); if (m >= since) months.push(Object.assign(mine(m), { ym: m })); }
  const past = []; for (let m = since; m < nowYm && m <= ym; m = addMonths(m, 1)) past.push(monthFlow(m));
  let streak = 0; for (let i = past.length - 1; i >= 0 && (saveTarget(past[i].ym) ? past[i].gross >= saveTarget(past[i].ym) - 0.004 : !target && past[i].gross > 0); i--) streak++;
  const top = h; h = '';
  if (streak >= 2) h += `<p class="save-cheer">${target ? `Target hit ${streak} months in a row.` : `${streak} months in a row with money saved.`}</p>`;
  if (months.length > 1) {
    // Each bar is gross savings against the target line. The hollow end is what special spending
    // took, so the solid part left is net savings. The legend only lists what's on the chart.
    const tgts = months.map(x => saveTarget(x.ym)), anyT = tgts.some(t => t > 0);
    const max = Math.max(1, ...tgts, ...months.map(x => Math.abs(x.gross))) * 1.1, pct = v => (v / max * 100).toFixed(1);
    const kind = x => x.gross < 0 ? 'down' : 'net';
    const anyDown = months.some(x => x.gross < 0), anyProj = months.some(x => x.ym >= nowYm);
    const chip = (cls, label) => `<span><i class="${cls}"></i>${label}</span>`;
    // Heading right above the bars, with the number column labelled once. Legend underneath.
    const legend = `<div class="lgd">${[
      chip('net', 'Net savings'), chip('sp', esc(spName)), chip('gr', 'Gross savings'), anyT ? chip('tg', 'Target') : '',
      anyDown ? chip('down', 'Spent more than earned') : '', anyProj ? chip('pj', 'Projected') : ''].join('')}</div>`;
    // Faint gridlines at round amounts behind the bars, labelled underneath, to gauge each part.
    const raw = max / 4, p10 = 10 ** Math.floor(Math.log10(raw)), f = raw / p10;
    const step = (f <= 1 ? 1 : f <= 2 ? 2 : f <= 2.5 ? 2.5 : f <= 5 ? 5 : 10) * p10, ticks = [];
    for (let v = step; v < max - step * 0.2; v += step) ticks.push(v);
    const axLabel = v => v >= 1000 ? +(v / 1000).toFixed(1) + 'k' : String(Math.round(v));
    const grid = `<div class="sv-grid" aria-hidden="true">${ticks.map(v => `<i style="left:${pct(v)}%"></i>`).join('')}</div>`;
    const axis = `<div class="sv-axis" aria-hidden="true"><span></span><span class="sv-ax">${[0].concat(ticks).map(v => `<i style="left:${pct(v)}%">${axLabel(v)}</i>`).join('')}</span><span></span></div>`;
    h += `<div class="sv-chart"><div class="sv-ch sv-ch-row"><span>Savings by month</span><span>Gross</span></div>`;
    h += `<div class="sv-hist">${grid}` + months.map((x, i) => {
      const proj = x.ym >= nowYm, k = kind(x), cut = x.gross > 0 ? Math.min(x.special, x.gross) : 0;
      return `<button class="sv-row${x.ym === ym ? ' cur' : ''}" data-act="goto-month" data-ym="${x.ym}" aria-label="${esc(monthLabel(x.ym))}: ${money(x.gross)} gross${x.special > 0.004 ? `, ${money(x.saved)} net after special spending` : ''}${proj ? ', projected' : ''}">
        <span class="sv-m">${esc(monthShort(x.ym))}</span>
        <span class="sp-track">${tgts[i] ? `<i class="save-tgt" style="left:${pct(tgts[i])}%"></i>` : ''}<span class="save-fill ${k}${proj ? ' proj' : ''}" style="width:${pct(Math.abs(x.gross))}%"></span>${cut > 0.004 ? `<span class="save-sp ${k}${proj ? ' proj' : ''}" style="left:${pct(x.gross - cut)}%;width:${pct(cut)}%"></span>` : ''}</span>
        <span class="num sv-v${x.gross < 0 ? ' t-bad' : ''}">${proj ? '≈' : ''}${money(x.gross)}</span></button>`;
    }).join('') + `</div>${axis}${legend}</div>`;
  }
  return top + fold('sv', 'Savings by month and year', h + yearRecap(ym, since, nowYm, spName)) + `</section>`;
}
// Looking back at a month, the year only counts up to it. Null for this month, later ones and December.
const upTo = ym => ym && ym < thisYm() && ym.slice(5) !== '12' ? ym : null;
// The year so far: gross savings, less each kind of special spending, gives net savings.
// This month counts as projected.
function yearRecap(ym, since, nowYm, spName) {
  const y = ym.slice(0, 4), to = upTo(ym), end = to || nowYm;
  let g = 0, n = 0, months = 0, special = 0;
  for (let m = 1; m <= 12; m++) {
    const mym = y + '-' + pad(m);
    if (mym < since || mym > end) continue;
    const f = mym === nowYm ? projectMonth(mym) : monthFlow(mym);
    g += f.gross; n += f.saved; special += f.special; months++;
  }
  if (!months) return '';
  const thisYear = y === nowYm.slice(0, 4), lines = [[spName, special]];
  return `<div class="sv-year"><div class="sv-ch">${esc(y)}${to ? ' to ' + esc(monthName(to)) : thisYear ? ' so far' : ''}</div><div class="sv-split" style="margin-top:4px;border-top:0;padding-top:0">
    <div><span>Gross savings</span><span class="num">${money(g)}</span></div>
    ${lines.map(([name, v]) => Math.abs(v) < 0.005 ? `<div><span>${esc(name)}</span><span class="num">${money(0)}</span></div>`
      : `<button class="sv-sp" data-act="sp-sheet" data-y="${esc(y)}"${to ? ` data-ym="${esc(to)}" data-scope="year"` : ''} aria-label="See all ${esc(name)} in ${esc(y)}${to ? ' to ' + esc(monthName(to)) : ''}"><span>${esc(name)}</span><span class="num">−${money(v)}</span>${CHEV}</button>`).join('')}
    <div class="net"><span>Net savings</span><span class="num">${money(n)}</span></div></div>
    ${thisYear ? to ? '' : `<p class="sv-note" style="margin-top:2px">${esc(monthName(nowYm))} counted as projected.</p>` : wrHasYear(y) ? `<button class="lnk" data-wr="year" data-y="${esc(y)}">See the ${esc(y)} wrap</button>` : ''}</div>`;
}
/* ---------- special spending ----------
   Every figure below comes from spYear: a year's Special Spending by trip or category, biggest first,
   your share only. Entries dated later in the year count too, since that money is already committed, unless
   you're looking back at a month (to): then the year stops there. */
function spYear(y, to) {
  const by = {}, today = todayISO();
  Object.keys(mo()).filter(m => m.slice(0, 4) === y && !(to && m > to)).forEach(m => monthTx(m).forEach(t => { if (t.type === 'exp' && isOutside(t.cat)) (by[t.cat] = by[t.cat] || []).push(t); }));
  const groups = Object.keys(by).map(id => ({ id, c: catById(id), list: by[id].sort((a, b) => b.d.localeCompare(a.d) || (b.t || 0) - (a.t || 0)), sum: spSum(by[id]) })).sort((a, b) => b.sum - a.sum);
  const all = [].concat(...groups.map(g => g.list));
  return { y, groups, total: spSum(all), later: spSum(all.filter(t => t.d > today)) };
}
const spSum = list => round2(list.reduce((n, t) => n + spendAmt(t), 0));
const inMonth = (list, ym) => list.filter(t => ymOf(t.d) === ym);
// The yearly Special Spending budget, kept by year: settings.spBudgets = { '2026': 6000 }. A year without
// its own figure keeps the latest earlier one. 0 means that year has none.
const spBudgetOwn = y => { const v = (st().spBudgets || {})[y]; return typeof v === 'number' && v >= 0 ? v : null; };
const spBudget = y => { const k = Object.keys(st().spBudgets || {}).filter(x => x <= y && spBudgetOwn(x) !== null).sort().pop(); return k ? spBudgetOwn(k) : 0; };
// The year against its budget, spread evenly over the days. Today counts in full, like the monthly plan.
// "rate" is where the year ends if spending carries on as it has up to today. It waits for March, as one early
// trip would throw it off, stops in the last week, when it says nothing new, and is left out while
// entries are dated ahead, since those aren't a rate.
function spPace(y, total, later) {
  const budget = spBudget(y), today = todayISO(), nowY = today.slice(0, 4), first = y + '-01-01';
  const nth = d => Math.round(dayDiff(d, first)) + 1, days = nth(y + '-12-31'), day = y < nowY ? days : y > nowY ? 0 : nth(today);
  const plan = budget * day / days, isNow = y === nowY, over = total > budget + 0.004, ahead = isNow && total > plan + 0.5;
  return { budget, days, day, plan, isNow, past: y < nowY, over, ahead, left: round2(budget - total), daysLeft: isNow ? days - day + 1 : 0,
    rate: isNow && day >= 60 && day <= days - 7 && total > 0 && later < 0.005 ? total / day * days : null,
    k: over ? 'bad' : ahead ? 'warn' : 'good' };
}
// Stats: this month, the year so far, how the year stands against its budget, then each trip or category.
function spStats(ym) {
  const y = ym.slice(0, 4), to = upTo(ym), Y = spYear(y, to), X = spPace(y, Y.total, Y.later), nowYm = ymOf(todayISO()), upY = to ? `${y} to ${monthName(to)}` : y;
  // Back at an earlier month there's only what was left of the budget then: pace is about today.
  if (to) Object.assign(X, { isNow: false, past: true, k: X.over ? 'bad' : 'good' });
  if (!Y.groups.length && !X.budget) return '';
  const month = round2(Y.groups.reduce((n, g) => n + spSum(inMonth(g.list, ym)), 0)), tone = 't-' + X.k;
  const pill = !X.budget ? '' : !X.isNow && !X.past ? '<span class="pill idle">Not started</span>'
    : pillOf({ k: X.k, icon: X.over ? ICON.over : X.ahead ? ICON.warn : ICON.ok, label: X.over ? 'Over budget' : X.past ? 'Within budget' : X.ahead ? 'Ahead of pace' : 'Within pace' });
  const fig = (scope, label, v) => `<button class="spf" data-act="sp-sheet" data-y="${y}" data-ym="${ym}" data-scope="${scope}" aria-label="${esc(label)}: ${money(v)}. See entries"><span class="spf-k">${esc(label)}${CHEV}</span><span class="num">${money(v)}</span></button>`;
  let h = `<section class="sec" id="special"><div class="sec-h"><h2>${SP_NAME}${X.budget && X.isNow ? iBtn('sp') : ''}</h2>${pill}</div>${X.budget && X.isNow ? '<!--pace-->' : ''}
    <div class="spf-row">${fig('month', ym === nowYm ? 'This month' : monthName(ym), month)}${fig('year', X.isNow ? `${y} so far` : upY, Y.total)}</div>`;
  if (X.budget) {
    // The bar is the year's budget. Once over, it's everything spent, in red, with the budget marked, like the month's bar.
    const top = Math.max(X.budget, Y.total), at = v => (Math.max(0, v) / top * 100).toFixed(1);
    const mk = X.over ? +at(X.budget) : X.isNow && X.day < X.days ? +at(X.plan) : null;
    h += `<button class="spb-go" data-act="sp-sheet" data-y="${y}" data-ym="${ym}" data-scope="year" aria-label="See ${SP_NAME} entries for ${esc(upY)}"><div class="hbar${mk !== null ? ' marked' : ''}">${mk !== null ? `<span class="hbar-lab" style="left:${Math.min(90, Math.max(8, mk))}%">${X.over ? 'Budget' : 'Today'}</span>` : ''}
      <div class="track lg"><div class="fill ${X.k}" style="width:${at(Y.total)}%"></div>${mk !== null ? `<div class="tick" style="left:${mk}%"></div>` : ''}</div></div>
      <div class="bar-sub"><span class="num">Budget ${money(X.budget)}</span><span class="${tone}">${X.over ? `${money(-X.left)} over budget` : X.isNow ? (Math.abs(X.plan - Y.total) < 0.5 ? 'Right on pace' : `${money(Math.abs(X.plan - Y.total))} ${X.ahead ? 'ahead of' : 'under'} pace`) : `${money(X.left)} ${X.past && !to ? 'under budget' : 'left'}`}</span></div></button>`;
    if (X.isNow) {
      const parts = [];
      if (!X.over) parts.push(`An even pace would be <span class="num">${money(X.plan)}</span> by today.`);
      if (!X.over) parts.push(X.daysLeft > 45 ? `You have <span class="num">${money(X.left)}</span> left, about <span class="num">${money(X.left / (X.daysLeft / (X.days / 12)))}</span> a month.` : `You have <span class="num">${money(X.left)}</span> left for the rest of ${y}.`);
      if (X.rate !== null) { const d = X.rate - X.budget; parts.push(`At this rate ${y} ends around <span class="num">${money(X.rate)}</span>${Math.abs(d) < 0.5 ? ', right on budget' : `, <span class="num">${money(Math.abs(d))}</span> ${d > 0 ? 'over' : 'under'} budget`}.`); }
      if (parts.length) h = h.replace('<!--pace-->', () => info('sp', `<p class="hero-note">${parts.join(' ')}</p>`));
    }
  } else if (atLeast('budget') && spBudgetYears().includes(y)) h += `<button class="btn small" data-act="sp-budget" data-y="${y}" style="margin-top:12px">Set a yearly budget</button>`;
  if (X.isNow && Y.later > 0.004) h += `<p class="hero-note">Includes <span class="num">${money(Y.later)}</span> dated later this year.</p>`;
  if (Y.groups.length > 1) h += `<div class="spt-h" aria-hidden="true"><span>Trip or category</span><span>${esc(monthShort(ym))}</span><span>${to ? 'To ' + esc(monthShort(to)) : y}</span></div>` + Y.groups.map(g => {
    const m = spSum(inMonth(g.list, ym));
    return `<button class="spt" data-act="sp-sheet" data-y="${y}" data-ym="${ym}" data-scope="year" data-id="${esc(g.id)}" aria-label="${esc(catName(g.id))}: ${money(m)} in ${esc(monthName(ym))}, ${money(g.sum)} in ${esc(upY)}">
      <span class="spt-n"><span class="crow-name">${esc(catName(g.id))}</span>${hasDates(g.c) ? `<small>${esc(tripRange(g.c))}</small>` : ''}</span><span class="num${Math.abs(m) < 0.005 ? ' nil' : ''}">${Math.abs(m) < 0.005 ? '–' : money(m)}</span><span class="num">${money(g.sum)}</span>${CHEV}</button>`;
  }).join('');
  return h + `</section>`;
}
// Pop-up: Special Spending for a month or its whole year, by trip or category, or just one of them (s.id).
// A trip that also has spending in another year shows its whole total too. Each entry opens to edit.
function specialSheet(el, s) {
  const y = s.y, to = upTo(s.ym), month = s.scope === 'month' && s.ym, name = month ? monthLabel(s.ym) : to ? `${y} up to ${monthName(to)}` : y;
  const groups = spYear(y, to).groups.filter(g => !s.id || g.id === s.id).map(g => {
    const list = month ? inMonth(g.list, s.ym) : g.list, all = hasDates(g.c) ? allTx().filter(t => t.type === 'exp' && t.cat === g.id) : list;
    return { id: g.id, c: g.c, list, sum: spSum(list), whole: all.length > list.length ? spSum(all) : null };
  }).filter(g => g.list.length);
  // Newest or largest first, for the trips and categories as well as the entries in each. Entries come newest first.
  const byAmt = S.spSort === 'amt';
  if (byAmt) groups.forEach(g => { g.list = g.list.slice().sort((a, b) => spendAmt(b) - spendAmt(a)); });
  groups.sort((a, b) => byAmt ? b.sum - a.sum : b.list[0].d.localeCompare(a.list[0].d));
  const total = groups.reduce((n, g) => n + g.sum, 0);
  const row = t => `<button class="tx" data-act="edit-tx" data-id="${esc(t.id)}" data-ym="${esc(ymOf(t.d))}"><span class="tx-cat sp-d"><b>${+t.d.slice(8)}</b><small>${esc(monthShort(ymOf(t.d)))}</small></span>
    <span class="tx-main"><span class="tx-m">${esc(t.m || catName(t.cat))}</span><span class="tx-acc">${owedOf(t) ? `<span class="tx-ow">${esc(owerName(t.owed.by))} owe${t.owed.by === 'work' ? 's' : ''} ${money(owedOf(t))}</span> · ` : ''}${esc(accShort(t.acc))}</span></span>
    ${owedOf(t) ? owedAmt(t) : `<span class="tx-amt">${money(spendAmt(t))}</span>`}</button>`;
  const why = s.id ? '' : atLeast('plan') ? ' It comes out of net savings, not gross savings or your target.' : atLeast('budget') ? " It isn't part of your monthly budgets." : '';
  const seg = s.ym ? `<div class="seg" role="group" aria-label="Show a month or the year">${[['month', monthName(s.ym)], ['year', to ? `${y} to ${monthShort(to)}` : y]].map(([v, l]) => `<button class="${(month ? 'month' : 'year') === v ? 'on' : ''}" data-act="sp-scope" data-scope="${v}" aria-pressed="${(month ? 'month' : 'year') === v}">${esc(l)}</button>`).join('')}</div>` : '';
  const sort = `<div class="seg" role="group" aria-label="Sort by">${[['date', 'Date', 'Newest first'], ['amt', 'Amount', 'Largest first']].map(([v, l, a]) => `<button class="${byAmt === (v === 'amt') ? 'on' : ''}" data-act="sp-sort" data-by="${v}" aria-label="${a}" aria-pressed="${byAmt === (v === 'amt')}">${l} ↓</button>`).join('')}</div>`;
  el.innerHTML = `<div class="grab"></div><h2>${s.id ? esc(catName(s.id)) : SP_NAME}</h2><div class="sp-ctl">${seg}${groups.length ? sort : ''}</div>
    <p class="muted" style="margin-top:0">${groups.length ? `<span class="num">${money(total, 0)}</span> in ${esc(name)}.${why}` : `Nothing in ${esc(name)}.`}</p>
    ${groups.map(g => {
      const sub = [tripRange(g.c), g.whole !== null ? `${money(g.whole, 0)} for the whole trip` : ''].filter(Boolean).join(' · ');
      return `<details class="day sp-day" data-id="${esc(g.id)}"${(!s.open || s.open.includes(g.id)) ? ' open' : ''}><summary class="day-h"><span>${esc(catName(g.id))}</span><span class="sp-sum"><span class="num">${money(g.sum, 0)}</span>${CHEV}</span></summary>${sub ? `<p class="sp-sub">${esc(sub)}</p>` : ''}${g.list.map(row).join('')}</details>`;
    }).join('')}
    <div class="sheet-actions" style="margin-top:12px"><button class="btn wide" data-act="close-sheet">Close</button></div>`;
}
const specialName = () => SP_NAME;

// What a budget is called: the months it covers. A whole calendar year is just the year.
function planName(p) {
  const list = plans(), mon = ym => monthShort(ym) + ' ' + ym.slice(0, 4), next = list[p ? list.indexOf(p) + 1 : 0];
  if (!next) return p ? 'From ' + mon(p.from) : 'Every month';
  const end = addMonths(next.from, -1);
  if (!p) return 'Until ' + mon(end);
  if (p.from === end) return mon(end);
  const y = end.slice(0, 4), same = p.from.slice(0, 4) === y;
  return same && p.from.endsWith('-01') && end.endsWith('-12') ? y : `${same ? monthShort(p.from) : mon(p.from)} – ${mon(end)}`;
}
// The Budget tab's row of budgets, and what the open one covers.
function planPicker(p) {
  const list = plans(), now = planOn(thisYm()), started = !p || p.from <= thisYm();
  const chip = x => `<button class="chip${x === p ? ' on' : ''}" data-act="plan-open" data-from="${x ? esc(x.from) : ''}" aria-pressed="${x === p}">${esc(planName(x))}</button>`;
  const note = !list.length ? ''
    : p === now ? 'This is the budget in use now.' : started ? 'This budget has ended. Changing it changes how those months are measured.'
    : `Starts in ${esc(monthLabel(p.from))}. Until then, your current budget stays in use.`;
  return `<div class="chips wrap" role="group" aria-label="Budgets by period">${[null].concat(list).map(chip).join('')}<button class="chip" data-act="plan-new">+ New budget</button></div>
    <p class="muted" style="font-size:13px;margin:0 0 14px">${note}${p ? ` <button class="lnk" data-act="plan-edit" data-from="${esc(p.from)}">Change start or remove</button>` : ''}</p>`;
}
function planSheet(el, s) {
  const p = s.from ? planAt(s.from) : null, y0 = +todayISO().slice(0, 4);
  let from = p ? p.from : s.start || (y0 + 1) + '-01';
  while (!p && planAt(from)) from = addMonths(from, 12);
  const first = Math.min(y0 - 1, +from.slice(0, 4), ...Object.keys(mo()).map(m => +m.slice(0, 4))), last = Math.max(y0 + 5, +from.slice(0, 4)), years = [];
  for (let y = first; y <= last; y++) years.push(y);
  el.innerHTML = `<div class="grab"></div><h2>${p ? 'Change budget' : 'New budget'}</h2>${s.trim ? `<p class="wr-trim">${s.trim.say}</p>` : ''}
    <div class="row2"><label class="field"><span>Starts in</span><select class="in" id="pl-m">${Array.from({ length: 12 }, (_, i) => `<option value="${pad(i + 1)}"${from.slice(5) === pad(i + 1) ? ' selected' : ''}>${esc(monthName('2026-' + pad(i + 1)))}</option>`).join('')}</select></label>
    <label class="field"><span>Year</span><select class="in" id="pl-y">${years.map(y => `<option${String(y) === from.slice(0, 4) ? ' selected' : ''}>${y}</option>`).join('')}</select></label></div>
    <p class="muted" style="font-size:13px;margin-top:-4px">${p ? 'It applies until your next budget starts. If you remove it, the budget before it carries on.' : 'It starts as a copy of the budget before it, so you only change what\'s different. Earlier months keep the budget they have.'}</p>
    <div class="sheet-actions">${p ? '<button class="btn danger" data-act="plan-del">Remove</button>' : '<button class="btn" data-act="close-sheet">Cancel</button>'}<button class="btn primary" data-act="plan-save">${p ? 'Save' : 'Create'}</button></div>`;
}
function savePlan() {
  const s = S.sheet, from = $('#pl-y').value + '-' + $('#pl-m').value, p = s.from ? planAt(s.from) : null;
  if (planAt(from) && planAt(from) !== p) return toast(`You already have a budget starting in ${monthLabel(from)}.`);
  if (p) p.from = from;
  else {
    const src = planOn(from), c = cats().filter(x => x.type === 'exp').map(x => catRaw(x, src)), budgets = {}, a = allowRaw(src);
    c.forEach(x => { if (x.budget > 0) budgets[x.id] = x.budget; });
    st().plans = plans().concat(Object.assign({ from, budgets, monthly: c.filter(isMonthly).map(x => x.id), income: incomeIn(src) || null }, a.cat ? { allow: clone(a) } : {}));
  }
  if (s.trim) { const q = planAt(from); if (s.trim.z) q.allow = Object.assign({}, q.allow, s.trim.z); else q.budgets = Object.assign({}, q.budgets, { [s.trim.id]: s.trim.to }); }
  st().plans.sort((a, b) => a.from.localeCompare(b.from));
  S.bgtFrom = from; saveSettings(); closeSheet(); render(); window.scrollTo(0, 0);
  toast(p ? 'Saved.' : `Budget from ${monthLabel(from)} added.`);
}
function removePlan() {
  st().plans = plans().filter(p => p.from !== S.sheet.from);
  if (!st().plans.length) delete st().plans;
  S.bgtFrom = null; saveSettings(); closeSheet(); render(); window.scrollTo(0, 0); toast('Budget removed.');
}
// Weekday and weekend amounts in the Budget tab. It turns on once both amounts are in.
const allowCat = p => { const a = allowRaw(p), list = cats().filter(c => c.type === 'exp'); return (list.find(c => c.id === a.cat) || list.find(c => /food|dining|meal/i.test(c.name)) || list[0] || {}).id || ''; };
function allowHint(p) {
  const a = allowIn(p), ym = planMonth(p);
  return a ? `<span class="num">${money(allowWeek(a), 0)}</span> a week. In ${esc(monthLabel(ym))} that makes a budget of <span class="num">${money(allowMonth(a, ym), 0)}</span>. It changes a little each month with the number of weekends.` : 'Fill in both amounts to turn it on.';
}
function allowSection(p) {
  const a = allowRaw(p), from = a.from === 6 ? 6 : 5, days = allowDays({ from });
  return `<section class="sec" id="allow"><details class="big-d"${a.wd > 0 || a.we > 0 ? ' open' : ''}><summary class="sec-h"><h2>Weekdays and weekends</h2>${CHEV}</summary>
    <p class="muted" style="font-size:13px;margin:0 0 12px">For one category, usually food, that costs more on weekends. Set an amount a day for each, and your daily allowance follows it. The monthly budget is worked out from the calendar.</p>
    <div class="bgt-edit">
      <label for="al-cat">Category</label><select class="in" id="al-cat" data-set="allow">${cats().filter(c => c.type === 'exp').map(c => `<option value="${esc(c.id)}"${c.id === allowCat(p) ? ' selected' : ''}>${esc(c.name)}</option>`).join('')}</select>
      <label for="al-from">Weekend starts on</label><select class="in" id="al-from" data-set="allow"><option value="5"${from === 5 ? ' selected' : ''}>Friday</option><option value="6"${from === 6 ? ' selected' : ''}>Saturday</option></select>
      <label for="al-wd">A day, <span id="al-wd-l">${days[0]}</span></label><input class="in num" id="al-wd" data-set="allow" inputmode="decimal" placeholder="Not set" value="${a.wd > 0 ? a.wd : ''}">
      <label for="al-we">A day, <span id="al-we-l">${days[1]}</span></label><input class="in num" id="al-we" data-set="allow" inputmode="decimal" placeholder="Not set" value="${a.we > 0 ? a.we : ''}">
    </div>
    <p class="muted" id="al-hint" style="font-size:13px;margin:12px 0 0">${allowHint(p)}</p></details>
  </section>`;
}
// Saves the section and updates the figures around it in place, so moving to the next box keeps its focus.
function saveAllow() {
  const p = openPlan(), at = p || st(), num = id => { const v = parseAmt($(id).value); return v > 0 ? round2(v) : null; };
  const a = { cat: $('#al-cat').value, wd: num('#al-wd'), we: num('#al-we'), from: +$('#al-from').value };
  if (a.wd || a.we) at.allow = a; else delete at.allow;
  delete at.rides;
  saveSettings();
  $('#al-wd').value = a.wd || ''; $('#al-we').value = a.we || '';
  const days = allowDays(a), on = allowIn(p);
  $('#al-wd-l').textContent = days[0]; $('#al-we-l').textContent = days[1]; $('#al-hint').innerHTML = allowHint(p);
  cats().filter(c => c.type === 'exp').forEach(c => {
    const x = catIn(c, p), f = document.getElementById('b-' + c.id), mine = !!on && on.cat === c.id;
    if (f) { f.disabled = mine; f.value = x.budget > 0 ? x.budget : ''; }
    const chip = document.querySelector(`[data-act="toggle-monthly"][data-id="${CSS.escape(c.id)}"]`); if (chip) chip.hidden = mine;
  });
  budgetTotals(p);
}
function budgetTotals(p) {
  const t = $('#bgt-total'); if (t) t.textContent = money(cats().filter(x => x.type === 'exp').map(x => catIn(x, p)).reduce((s, x) => s + (x.budget > 0 ? x.budget : 0), 0), 0);
  const g = $('#s-tgt-v'); if (g) g.textContent = targetText();
  budgetLive();
}
/* Splitting taxis out of Transport: taxi and ride-hailing entries move to a Taxi category, in every
   month, along with what's remembered about those merchants. Each budget is shared between the two the
   way the last six months of spending were, so totals stay the same. */
function taxiSplit() {
  const list = cats().filter(c => c.type === 'exp'), src = list.find(c => /^(public )?transport(ation)?$/i.test(c.name.trim())) || list.find(c => c.id === 'transport');
  if (!src || catById('taxi') || cats().some(c => /taxi|ride/i.test(c.name))) return null;
  const mine = allTx().filter(t => t.type === 'exp' && t.cat === src.id), isRide = t => RIDE_RE.test(t.m || ''), rides = mine.filter(isRide);
  if (!rides.length || rides.length === mine.length) return null;
  const since = addDays(todayISO(), -183), recent = mine.filter(t => t.d > since && t.d <= todayISO()), sum = a => a.reduce((n, t) => n + spendAmt(t), 0);
  const all = sum(recent), share = all > 0 ? Math.min(1, Math.max(0, sum(recent.filter(isRide)) / all)) : 0.5;
  const parts = b => { const x = Math.round(b * share); return [round2(b - x), x]; };
  return { src, rides, share, parts, name: /transport/i.test(src.name) ? 'Bus/MRT' : src.name };
}
function taxiCard() {
  const x = taxiSplit();
  return x ? `<p class="muted" style="font-size:13px;margin:10px 0 0">Taxis and ${esc(x.src.name)} share one budget. <button class="lnk" data-act="taxi-open">Split out taxis</button></p>` : '';
}
function taxiSheet(el) {
  const x = taxiSplit(), b = x ? catRaw(x.src, openPlan()).budget : 0, n = x ? x.rides.length : 0, parts = b > 0 ? x.parts(b) : null;
  el.innerHTML = !x ? '' : `<div class="grab"></div><h2>Split out taxis</h2>
    <p class="muted" style="font-size:14px;margin:0 0 8px"><b>${n}</b> taxi and ride-hailing ${n === 1 ? 'entry moves' : 'entries move'} from ${esc(x.src.name)} to a new <b>Taxi</b> category, in every month.${x.name !== x.src.name ? ` What's left is renamed <b>${esc(x.name)}</b>.` : ''} New ones go to Taxi on their own. Taxi stays out of your daily allowance and is checked against its own monthly budget.</p>
    ${parts ? `<p class="muted" style="font-size:14px;margin:0 0 8px">Your <span class="num">${money(b, 0)}</span> budget becomes <span class="num">${money(parts[0], 0)}</span> for ${esc(x.name)} and <span class="num">${money(parts[1], 0)}</span> for Taxi, the way you've spent it lately. You can change both afterwards.</p>` : ''}
    <div class="sheet-actions"><button class="btn" data-act="close-sheet">Cancel</button><button class="btn primary" data-act="taxi-go">Split</button></div>`;
}
function splitTaxi() {
  const x = taxiSplit(); if (!x) return closeSheet();
  const s = st(), id = x.src.id, taxi = { id: 'taxi', name: 'Taxi', type: 'exp', budget: null, freq: 'monthly' };
  if (x.src.budget > 0) { const [a, b] = x.parts(x.src.budget); x.src.budget = a || null; taxi.budget = b || null; }
  plans().forEach(p => {
    if (p.budgets[id] > 0) { const [a, b] = x.parts(p.budgets[id]); if (a) p.budgets[id] = a; else delete p.budgets[id]; if (b) p.budgets.taxi = b; }
    p.monthly.push('taxi');
  });
  x.src.name = x.name;
  s.categories.splice(s.categories.indexOf(x.src) + 1, 0, taxi);
  const moved = new Set(x.rides);
  Object.keys(mo()).forEach(ym => { let hit = false; monthTx(ym).forEach(t => { if (moved.has(t)) { t.cat = 'taxi'; hit = true; } }); if (hit) saveMonth(ym); });
  Object.values(s.rules || {}).forEach(r => { if (r.c === id && RIDE_RE.test(r.m || '')) r.c = 'taxi'; });
  saveSettings(); closeSheet(); render(); toast(`${x.rides.length} ${x.rides.length === 1 ? 'entry' : 'entries'} moved to Taxi.`);
}
function vBudget() {
  const p = openPlan(), al = allowIn(p), inB = cats().filter(c => c.type === 'exp').map(c => catIn(c, p));
  const total = inB.reduce((s, c) => s + (c.budget > 0 ? c.budget : 0), 0);
  return `<section class="sec"><div class="sec-h"><h2>Monthly budgets${iBtn('bg')}</h2></div>
    ${info('bg', `<p class="hero-note">${plans().length ? '' : 'The same budget applies to every month. Add a new one to change it from a month you choose, like next January. '}Daily categories share your allowance for each day. Monthly is for bills like rent, which stay out of the allowance. Tap the word on a row to switch it.</p><p class="hero-note">Projected savings is your expected income minus your budgets, and it's the target on Stats. Changes save as you go.</p>`)}
    ${planPicker(p)}
    ${(() => { const C = budgetCmp(p), has = c => c.budget > 0 || C.was[c.id] > 0 || (S.bgtShow && S.bgtShow[c.id]), rest = inB.filter(c => !has(c));
      return `<div class="bg-sum"><div><span>Total a month</span><b class="num" id="bgt-total">${C.total}</b><small id="bd-total">${C.dTotal}</small></div>${atLeast('plan') ? `<div><span>Projected savings</span><b class="num" id="bgt-save">${C.save || 'Not set'}</b><small id="bd-save">${C.dSave}</small></div>` : ''}</div>${C.vs ? `<p class="bg-vs">Compared with your budget ${esc(C.vs)}.</p>` : ''}<div class="bg-list">${atLeast('plan') ? `<div class="bg-row inc"><i class="crow-ic" aria-hidden="true">${catIcon('salary')}</i><label for="s-inc">Expected income</label><input class="in num" id="s-inc" data-set="expIncome" inputmode="decimal" placeholder="Not set" value="${incomeIn(p) || ''}"></div>` : ''}${inB.filter(has).map(c => `<div class="bg-row"><i class="crow-ic" aria-hidden="true">${catIcon(c.id)}</i><label for="b-${esc(c.id)}">${esc(c.name)}<small id="bd-${esc(c.id)}">${C.cats[c.id]}</small></label>${al && al.cat === c.id ? '' : `<button class="bg-t" data-act="toggle-monthly" data-id="${esc(c.id)}" aria-label="${esc(c.name)} is ${isMonthly(c) ? 'a monthly bill. Switch to daily' : 'daily spending. Switch to monthly'}">${isMonthly(c) ? 'Monthly' : 'Daily'}</button>`}
        <input class="in num" id="b-${esc(c.id)}" data-set="budget" data-id="${esc(c.id)}" inputmode="decimal" placeholder="0" value="${c.budget > 0 ? c.budget : ''}"${al && al.cat === c.id ? ' disabled' : ''}></div>`).join('')}
        </div>
        ${rest.length ? `<details class="why"${inB.some(has) ? '' : ' open'}><summary>Add a category${CHEV}</summary><div class="chips wrap" style="margin-top:8px">${rest.map(c => `<button class="chip" data-act="bgt-add" data-id="${esc(c.id)}">${esc(c.name)}</button>`).join('')}</div></details>` : ''}
`; })()}
    ${taxiCard()}
  </section>
  ${allowSection(p)}
  ${offSection()}
  ${spSection()}`;
}
/* Days off budget: a calendar to tap, with its own months, in the Budget tab and in a pop-up from Stats. A trip
   fills in its dates, and each day can still be changed. */
const offTrips = ym => spCats().filter(c => hasDates(c) && (c.to >= todayISO() || (c.from <= ym + '-31' && c.to >= ym + '-01'))).sort((a, b) => a.from.localeCompare(b.from));
const tripDays = c => { const l = []; for (let d = c.from; d <= c.to && l.length < 400; d = addDays(d, 1)) l.push(d); return l; };
function offCal() {
  const ym = S.offYm || thisYm(), n = offIn(ym), sum = l => l.reduce((t, c) => t + (isMonthly(c) ? 0 : c.budget), 0), was = sum(budgetFull(ym)), lead = (weekday(ym + '-01') + 6) % 7, trips = offTrips(ym);
  const cells = '<span class="cal-d blank"></span>'.repeat(lead) + Array.from({ length: daysIn(ym) }, (_, i) => { const iso = ym + '-' + pad(i + 1), off = isOff(iso);
    return `<button class="cal-d${off ? ' off' : ''}${iso === todayISO() ? ' now' : ''}" data-act="off-day" data-d="${iso}" aria-pressed="${off}" aria-label="${esc(dayLabel(iso))}, ${off ? 'off budget' : 'on budget'}"><span class="cal-n">${i + 1}</span>${off ? '<span class="off-t">Off</span>' : ''}</button>`; }).join('');
  return `<div class="offc"><div class="off-m"><button class="icon-btn" data-act="off-month" data-k="-1" aria-label="Previous month">${ICON.prev}</button><b>${esc(monthLabel(ym))}</b><button class="icon-btn" data-act="off-month" data-k="1" aria-label="Next month">${ICON.next}</button></div>
    <div class="cal">${['M', 'T', 'W', 'T', 'F', 'S', 'S'].map(w => `<span class="cal-w">${w}</span>`).join('')}${cells}</div>
    ${trips.length ? `<div class="chips wrap off-trips">${trips.map(c => { const on = tripDays(c).every(isOff); return `<button class="chip${on ? ' on' : ''}" data-act="off-trip" data-id="${esc(c.id)}" aria-pressed="${on}">${esc(c.name)}, ${esc(tripRange(c).replace(/ \d{4}$/, ''))}</button>`; }).join('')}</div>` : ''}
    <p class="st-note" aria-live="polite">${!was ? `There are no daily budgets in ${esc(monthName(ym))} to take days off.` : n ? `${n} day${n === 1 ? '' : 's'} off. ${esc(monthName(ym))}'s daily budgets add up to <span class="num">${money(sum(budgetCats(ym)), 0)}</span> instead of <span class="num">${money(was, 0)}</span>.` : `No days off in ${esc(monthName(ym))}.`}</p></div>`;
}
const OFF_SAY = 'Tap days that shouldn\'t use your monthly budget, like days overseas. Their share comes off the month\'s daily budgets. Everyday spending on them still counts, unless you move it to Special Spending.';
function offSection() {
  if (S.offOpen === undefined) S.offOpen = offDays().some(d => d >= thisYm() + '-01');
  return `<section class="sec" id="off"><details class="big-d" id="off-d"${S.offOpen ? ' open' : ''}><summary class="sec-h"><h2>Days off budget</h2>${CHEV}</summary>
    <p class="muted" style="font-size:13px;margin:0 0 12px">${OFF_SAY}</p>${offCal()}</details></section>`;
}
function offSheet(el) {
  el.innerHTML = `<div class="grab"></div><h2>Days off budget</h2><p class="muted" style="font-size:13px;margin:0 0 12px">${OFF_SAY}</p>${offCal()}
    <div class="sheet-actions"><button class="btn primary" data-act="close-sheet">Done</button></div>`;
}
document.addEventListener('toggle', e => { if (e.target.id === 'off-d') S.offOpen = e.target.open; }, true);
// Switches days off, or back on, and redraws the calendar in place so the page stays where it is.
function offSet(days, off) {
  const l = new Set(offDays()); days.forEach(d => { if (off) l.add(d); else l.delete(d); });
  if (l.size) st().off = [...l].sort(); else delete st().off;
  saveSettings(); if (S.sheet) { const y = window.scrollY; render(); window.scrollTo(0, y); }
}
function offDraw(sel) { const root = S.sheet ? $('#sheet') : $('#view'), e = root.querySelector('.offc'); if (!e) return; e.outerHTML = offCal(); const f = root.querySelector(sel); if (f) f.focus({ preventScroll: true }); }
// Special Spending in the Budget tab: categories without dates first, then trips, newest first. Trips
// that ended over a month ago sit under Past trips. A trip shows everything spent on it,
// and a category without dates what's been spent in it this year.
const spBudgetYears = () => { const y = +todayISO().slice(0, 4); return [String(y), String(y + 1)]; };
const spBudgetHint = y => spBudget(y) > 0 ? money(spBudget(y), 0) : 'No budget';
function spSection() {
  const spent = {}, thisY = todayISO().slice(0, 4), cut = addDays(todayISO(), -30);
  allTx().forEach(t => { if (t.type === 'exp' && isOutside(t.cat) && (hasDates(catById(t.cat)) || t.d.slice(0, 4) === thisY)) spent[t.cat] = (spent[t.cat] || 0) + spendAmt(t); });
  const list = spCats(), trips = list.filter(hasDates).sort((a, b) => b.from.localeCompare(a.from));
  const now = list.filter(c => !hasDates(c)).concat(trips.filter(c => c.to >= cut)), past = trips.filter(c => c.to < cut);
  const row = c => `<button class="crow plain" data-act="sp-edit" data-id="${esc(c.id)}"><span class="crow-top"><span class="crow-name">${esc(c.name)}</span><span class="crow-st num">${money(spent[c.id] || 0, 0)}</span></span><span class="crow-amt">${hasDates(c) ? esc(tripRange(c)) : `Spent in ${thisY}`}</span>${CHEV}</button>`;
  return `<section class="sec"><div class="sec-h"><h2>${SP_NAME}${iBtn('spb')}</h2></div>
    ${info('spb', `<p class="hero-note">Trips and one-offs like furniture. ${atLeast('plan') ? 'They count toward your balances and net savings, not your monthly budgets or savings target.' : "They don't count toward your monthly budgets."} Give a trip its dates and it's picked for you when you choose Special Spending during them.</p><p class="hero-note">The budget covers the whole year. Leave next year empty to keep the same amount.</p>`)}
    <div class="bgt-edit" style="margin:12px 0 6px">${spBudgetYears().map(y => `<label for="spb-${y}">Budget for ${y}</label>
      <input class="in num" id="spb-${y}" data-set="spBudget" data-y="${y}" inputmode="decimal" placeholder="${esc(spBudgetHint(y))}" value="${spBudgetOwn(y) === null ? '' : spBudgetOwn(y)}">`).join('')}</div>
    ${now.map(row).join('')}${past.length ? `<div class="crow-h">Past trips</div>${past.map(row).join('')}` : ''}
    <button class="btn small" data-act="sp-new" style="margin-top:10px">Add a trip or category</button>
  </section>`;
}
function spSheet(el, s) {
  const c = s.id ? catById(s.id) : null;
  el.innerHTML = `<div class="grab"></div><h2>${c ? esc(c.name) : 'New trip or category'}</h2>
    <label class="field"><span>Name</span><input class="in" id="sc-name" value="${esc(c ? c.name : '')}" maxlength="32" placeholder="Japan trip" autocomplete="off"></label>
    <div class="row2"><label class="field"><span>From</span><input class="in" id="sc-from" type="date" value="${esc(c && c.from || '')}"></label>
    <label class="field"><span>To</span><input class="in" id="sc-to" type="date" value="${esc(c && c.to || '')}"></label></div>
    <button type="button" class="lnk sc-clear" id="sc-clear" data-act="sc-clear"${hasDates(c) ? '' : ' hidden'}>Remove dates</button>
    <p class="muted" style="font-size:13px;margin-top:-4px">For a trip, add its dates. It's picked for you when you choose Special Spending for a payment dated within them. Leave the dates empty for one-offs.</p>
    <div class="sheet-actions">${c ? `<button class="btn danger" data-act="del-cat" data-id="${esc(c.id)}">Remove</button>` : '<button class="btn" data-act="close-sheet">Cancel</button>'}<button class="btn primary" data-act="sc-save">Save</button></div>`;
}
// Safari on iPhone has no clear button for a date that's already filled in, so the sheet has its own.
const scDates = () => ['#sc-from', '#sc-to'].map(id => $(id)).filter(Boolean);
document.addEventListener('input', e => { if (e.target.id === 'sc-from' || e.target.id === 'sc-to') $('#sc-clear').hidden = !scDates().some(x => x.value); });
function clearSpDates() { scDates().forEach(x => { x.value = ''; }); $('#sc-clear').hidden = true; $('#sheet [data-act=sc-save]').focus({ preventScroll: true }); }
function saveSpCat() {
  const s = S.sheet, name = $('#sc-name').value.trim(), from = $('#sc-from').value, to = $('#sc-to').value;
  if (!name) return flagField('sc-name', 'Give it a name.');
  if (!from !== !to) return toast('Add both dates, or neither.');
  if (from && to < from) return toast('The trip has to end on or after the day it starts.');
  const c = s.id ? catById(s.id) : { id: 'c' + newId(), type: 'sp', budget: null };
  Object.assign(c, { name: name.slice(0, 32) });
  if (from) Object.assign(c, { from, to }); else { delete c.from; delete c.to; }
  if (!s.id) st().categories.push(c);
  saveSettings(); closeSheet(); render(); toast(s.id ? 'Saved.' : `${c.name} added.`);
}

// Net at the end of this month: today's net, plus income still to come, less spending still to come.
// "Still to come" is this month's projection (every budget used up, income as expected) less what has
// already moved a balance. Same as today's net + projected savings + spending so far - income so far.
function monthEndNet(net) {
  const today = todayISO(), ym = ymOf(today), p = projectMonth(ym);
  let inc = 0, sp = 0;
  monthTx(ym).forEach(t => { if (moneyDay(t) > today) return; if (t.type === 'inc') inc += t.amt; else if (t.type === 'exp') sp += spendAmt(t); });
  const incLeft = Math.max(0, p.inc - inc), spLeft = Math.max(0, p.sp - sp);
  return { ym, end: round2(net + incLeft - spLeft), incLeft, spLeft, paced: !!p.paced };
}
// Net at the end of the year: the month's projected end, then every later month's expected income less its
// budgets, less the Special Spending still to come. That is what's left of the yearly budget, or more if
// your pace so far runs past it. In December the month's end is already the year's, so it looks at the
// next year. Null without expected income, as it would only ever fall.
function yearEndNet(E) {
  const today = todayISO(), y = E.ym.slice(5) === '12' ? String(+E.ym.slice(0, 4) + 1) : E.ym.slice(0, 4);
  if (!(incomeOn(y + '-12') > 0)) return null;
  // What today's net or the month's end already counts: anything paid by today, or dated this month.
  const counted = t => ymOf(t.d) <= E.ym || moneyDay(t) <= today;
  let end = E.end;
  for (let m = addMonths(E.ym, 1); m <= y + '-12'; m = addMonths(m, 1)) {
    const p = projectMonth(m);
    end += p.inc - (p.sp - p.special);
    monthTx(m).filter(counted).forEach(t => { if (t.type === 'inc') end -= t.amt; else if (t.type === 'exp' && !isOutside(t.cat)) end += spendAmt(t); });
  }
  const Y = spYear(y), X = spPace(y, Y.total, Y.later), all = [].concat(...Y.groups.map(g => g.list));
  const special = Math.max(0, Math.max(X.budget, X.rate || 0, Y.total) - spSum(all.filter(counted)));
  return { y, end: round2(end - special), special: round2(special) };
}
/* ---------- net by day ----------
   Net at the end of each day, worked out the same way as Net in Balances: what's in your accounts, less
   what's owed on cards, plus what work and friends owe you. Each day counts from the latest balance
   you'd entered by then. Before a card's first balance, its figure is worked back from that balance
   and the entries before it. */
function netSeries(days) {
  const today = todayISO(), all = allTx(), ids = Object.keys(balances());
  if (!ids.length) return [];
  let first = today;
  all.forEach(t => { if ((ids.includes(t.acc) || ids.includes(t.to)) && t.d < first) first = t.d; });
  const start = addDays(today, -(days - 1)), from = first > start ? first : start, dates = [];
  for (let d = from; d <= today; d = addDays(d, 1)) dates.push(d);
  const net = dates.map(() => 0);
  ids.forEach(id => {
    const cps = all.filter(t => t.type === 'adj' && isFinite(t.bal) && t.acc === id).sort((a, b) => a.d.localeCompare(b.d) || (a.t || 0) - (b.t || 0));
    const moves = all.filter(t => t.type !== 'adj' && (t.acc === id || t.to === id)).map(t => ({ d: moneyDay(t), t: t.t, f: flowOf(t, id) })).filter(x => x.f && x.d <= today);
    dates.forEach((D, i) => {
      let cp = null; cps.forEach(c => { if (c.d <= D) cp = c; });
      let v;
      if (cp) { v = cp.bal; moves.forEach(x => { if (x.d <= D && sameOrAfter(x, cp)) v += x.f; }); }
      else { v = cps[0].bal; moves.forEach(x => { if (x.d > D && !sameOrAfter(x, cps[0])) v -= x.f; }); }
      net[i] += v;
    });
  });
  OWERS.forEach(([by]) => {
    const ev = [];
    all.forEach(t => { if (owedOf(t) && t.owed.by === by) ev.push([moneyDay(t), owedOf(t)]); else if (t.type === 'back' && t.by === by) ev.push([moneyDay(t), -t.amt]); });
    dates.forEach((D, i) => { net[i] += Math.max(0, ev.reduce((n, [d, a]) => n + (d <= D ? a : 0), 0)); });
  });
  return dates.map((d, i) => ({ d, v: round2(net[i]) }));
}
const NW_RANGES = [[91, '3 months'], [0, 'YTD'], [20000, 'Max']];
// Under Net when you tap it: a line of Net by day, then a dashed line to where the month is projected
// to end, with each month marked along the bottom. Drag along it to see a day's figure and change.
function netChart() {
  const days = NW_RANGES.some(r => r[0] === S.nwDays) ? S.nwDays : 91, pts = netSeries(days || Math.round(dayDiff(todayISO(), todayISO().slice(0, 4) + '-01-01')) + 1);
  const seg = `<div class="seg" role="group" aria-label="How far back">${NW_RANGES.map(([n, l]) => `<button class="${n === days ? 'on' : ''}" data-act="nw-range" data-n="${n}" aria-pressed="${n === days}">${l}</button>`).join('')}</div>`;
  if (pts.length < 2) { S.nw = null; return seg + `<p class="muted" style="font-size:13px;margin:10px 0 0">Your net shows here day by day from tomorrow.</p>`; }
  const today = todayISO(), E = monthEndNet(pts[pts.length - 1].v), endD = E.ym + '-' + pad(daysIn(E.ym));
  const ends = endD > today ? [{ d: endD, v: E.end, l: 'End of ' + monthName(E.ym) }] : [], YE = days === 91 ? null : yearEndNet(E);
  if (YE && YE.y + '-12-31' > endD) ends.push({ d: YE.y + '-12-31', v: YE.end, l: 'End of ' + YE.y });
  const span = pts.length + (ends.length ? Math.round(dayDiff(ends[ends.length - 1].d, today)) : 0);
  const vals = pts.map(p => p.v).concat(ends.map(p => p.v));
  let lo = Math.min(...vals), hi = Math.max(...vals);
  if (hi - lo < 1) { lo -= 50; hi += 50; }
  const pd = (hi - lo) * 0.08; lo -= pd; hi += pd;
  const X = i => i / (span - 1) * 100, Y = v => (hi - v) / (hi - lo) * 100;
  pts.forEach((p, i) => { p.x = X(i); p.y = Y(p.v); });
  ends.forEach(p => { p.x = X(pts.length - 1 + Math.round(dayDiff(p.d, today))); p.y = Y(p.v); });
  const end = ends[ends.length - 1] || null, last = pts[pts.length - 1];
  S.nw = { pts, ends };
  // Gridlines at round amounts, labelled on the left.
  const raw = (hi - lo) / 3, p10 = 10 ** Math.floor(Math.log10(raw)), f = raw / p10;
  const step = (f <= 1 ? 1 : f <= 2 ? 2 : f <= 2.5 ? 2.5 : f <= 5 ? 5 : 10) * p10, grid = [];
  for (let v = Math.ceil(lo / step) * step; v <= hi; v += step) grid.push(v);
  const yl = v => (v < 0 ? '−' : '') + (Math.abs(v) >= 1000 ? +(Math.abs(v) / 1000).toFixed(1) + 'k' : String(Math.round(Math.abs(v))));
  // Month markers: a faint line where each month starts, named along the bottom. The month the range
  // starts in is named at the left edge when there's room.
  const marks = [];
  for (let i = 1; i < span; i++) { const d = addDays(pts[0].d, i); if (d.slice(8) === '01') marks.push({ x: X(i), ym: ymOf(d) }); }
  const names = (marks.length && marks[0].x < 9 ? [] : [{ x: 0, ym: ymOf(pts[0].d) }]).concat(marks);
  let prev = -99; const shownNames = names.filter(m => { const ok = m.x - prev >= 10 && m.x <= 94; if (ok) prev = m.x; return ok; });
  const line = pts.map((p, i) => `${i ? 'L' : 'M'}${(p.x * 3).toFixed(2)} ${(p.y * 1.4).toFixed(2)}`).join('');
  const area = `${line}L${(last.x * 3).toFixed(2)} 140L0 140Z`;
  return `${seg}<div class="nw-read" id="nw-read">${nwRead()}</div>
    <div class="nw-plot" aria-label="Net by day, ${esc(fmtDate(pts[0].d))} to today: ${money(pts[0].v, 0)} to ${money(last.v, 0)}${end ? `, ${money(end.v, 0)} projected, ${esc(end.l.toLowerCase())}` : ''}" role="img">
      ${grid.map(v => `<i class="nw-gl" style="top:${Y(v).toFixed(2)}%"><b>${yl(v)}</b></i>`).join('')}
      ${marks.map(m => `<i class="nw-mo" style="left:${m.x.toFixed(2)}%"></i>`).join('')}
      <svg viewBox="0 0 300 140" preserveAspectRatio="none" aria-hidden="true">
        ${lo < 0 && hi > 0 ? `<line x1="0" x2="300" y1="${(Y(0) * 1.4).toFixed(2)}" y2="${(Y(0) * 1.4).toFixed(2)}" class="nw-zero"/>` : ''}
        <path d="${area}" class="nw-area"/><path d="${line}" class="nw-line"/>
        ${end ? `<path fill="none" d="${[last].concat(ends).map((p, i) => `${i ? 'L' : 'M'}${(p.x * 3).toFixed(2)} ${(p.y * 1.4).toFixed(2)}`).join('')}" class="nw-proj"/>` : ''}
      </svg>
      <span class="nw-dot" style="left:${last.x.toFixed(2)}%;top:${last.y.toFixed(2)}%"></span>
      ${ends.map(p => `<span class="nw-dot end" style="left:${p.x.toFixed(2)}%;top:${p.y.toFixed(2)}%"></span>`).join('')}
      <span class="nw-hair" id="nw-hair"></span><span class="nw-dot cur" id="nw-cur"></span>
    </div>
    <div class="nw-x" aria-hidden="true">${shownNames.map(m => `<span style="left:${m.x.toFixed(2)}%">${esc(monthShort(m.ym))}</span>`).join('')}</div>
    <p class="muted" style="font-size:12px;margin:8px 0 0">Net at the end of each day.${end ? ` The dashed line is your projection to the end of ${esc(end.l.replace('End of ', ''))}.` : ''} Drag along the line to see a day.</p>`;
}
// The line above the chart: the change over the range, or the day you're on and its change.
function nwRead(i) {
  const N = S.nw; if (!N) return '';
  const pts = N.pts, last = pts.length - 1, tag = (d, tail) => Math.abs(d) < 0.5 ? `no change ${tail}` : `<span class="${d > 0 ? 'up' : 'down'}">${d > 0 ? '▲' : '▼'} ${money(Math.abs(d), 0)}</span> ${tail}`;
  if (i === undefined) return tag(pts[last].v - pts[0].v, `since ${esc(fmtDate(pts[0].d))}`);
  if (i > last) { const e = N.ends[i - last - 1]; return `<b class="num">${money(e.v, 0)}</b> ${esc(e.l)}, projected`; }
  return `<b class="num">${money(pts[i].v, 0)}</b> ${esc(i === last ? 'Today' : dayLabel(pts[i].d))}${i ? ' · ' + tag(pts[i].v - pts[i - 1].v, 'that day') : ''}`;
}
function nwScrub(plot, clientX) {
  const N = S.nw, read = $('#nw-read'), hair = $('#nw-hair'), cur = $('#nw-cur'); if (!N || !read) return;
  const r = plot.getBoundingClientRect(), fx = Math.max(0, Math.min(1, (clientX - r.left) / r.width)) * 100;
  // The nearest day, or the month's projected end once you're past today.
  const all = N.pts.concat(N.ends); let i = 0; all.forEach((p, k) => { if (Math.abs(p.x - fx) < Math.abs(all[i].x - fx)) i = k; });
  const p = all[i];
  read.innerHTML = nwRead(i);
  hair.style.display = cur.style.display = 'block'; hair.style.left = p.x.toFixed(2) + '%';
  cur.style.left = p.x.toFixed(2) + '%'; cur.style.top = p.y.toFixed(2) + '%';
}
function nwReset() {
  const read = $('#nw-read'), hair = $('#nw-hair'), cur = $('#nw-cur');
  if (read) read.innerHTML = nwRead(); if (hair) hair.style.display = 'none'; if (cur) cur.style.display = 'none';
}
document.addEventListener('pointerdown', e => { const pl = e.target.closest && e.target.closest('.nw-plot'); if (pl) nwScrub(pl, e.clientX); });
document.addEventListener('pointermove', e => { const pl = e.target.closest && e.target.closest('.nw-plot'); if (pl && (e.pointerType === 'mouse' || e.buttons)) nwScrub(pl, e.clientX); });
['pointerup', 'pointercancel'].forEach(k => document.addEventListener(k, e => { if (e.pointerType !== 'mouse') nwReset(); }));
document.addEventListener('pointerout', e => { if (e.pointerType === 'mouse' && e.target.closest && e.target.closest('.nw-plot') && !(e.relatedTarget && e.relatedTarget.closest && e.relatedTarget.closest('.nw-plot'))) nwReset(); });
function vCards() {
  const list = accts(), bals = balances();
  let h = '';
  if (!list.length) {
    h += `<div class="empty"><b>Add your cards</b>Each transaction is tagged to a card so you can see spending per card.</div>`;
  }
  // Balances, the month-end projection and what you're owed come with Save and plan.
  const full = atLeast('plan');
  const ids = Object.keys(bals), ow = owedState(), toYou = round2(OWERS.reduce((n, [by]) => n + Math.max(0, ow[by].outstanding), 0));
  if (!(ids.length && full && S.nwOpen)) S.nw = null;
  if (ids.length && full) {
    let assets = 0, owed = 0;
    ids.forEach(id => { const v = bals[id].v; if (isLiab(accById(id))) owed -= v; else assets += v; });
    const net = assets + toYou - owed;
    h += `<section class="sec"><div class="sec-h"><h2>Balances${iBtn('bal')}</h2></div>
      <div class="bal-sum">
        <div><span>In your accounts</span><span class="num">${money(assets, 0)}</span></div>
        ${toYou > 0.004 ? `<div><span>Owed to you</span><span class="num">${money(toYou, 0)}</span></div>` : ''}
        <div><span>Owed on cards</span><span class="num">${money(owed, 0)}</span></div>
        <button class="net nw-tog" data-act="nw-toggle" aria-expanded="${!!S.nwOpen}"><span>Net${S.nwOpen ? ICON.up : ICON.down}</span><span class="num${net < 0 ? ' t-bad' : ''}">${money(net, 0)}</span></button>
        ${S.nwOpen ? `<div class="nw-box">${netChart()}</div>` : ''}
        ${(() => {
          const E = monthEndNet(net), YE = yearEndNet(E), untracked = accts().some(a => !bals[a.id] && monthTx(E.ym).some(t => t.acc === a.id || t.to === a.id));
          return `<div class="proj"><span>End of ${esc(monthName(E.ym))}, projected</span><span class="num${E.end < 0 ? ' t-bad' : ''}">${money(E.end, 0)}</span></div>${YE ? `<div class="proj yr"><span>End of ${YE.y}, projected</span><span class="num${YE.end < 0 ? ' t-bad' : ''}">${money(YE.end, 0)}</span></div>` : ''}
            ${info('bal', `<p class="proj-note">Net now, plus <span class="num">${money(E.incLeft, 0)}</span> of income still to come, less <span class="num">${money(E.spLeft, 0)}</span> of spending still to come ${E.paced ? 'if you spend your daily budget each day from today' : 'if every budget is used up'}.${YE && YE.special > 0.5 ? ` ${YE.y} also allows for <span class="num">${money(YE.special, 0)}</span> more Special Spending.` : ''}${untracked ? ' Cards and accounts without a balance aren\'t in Net, so this is a rough guide until they all have one.' : ''}</p>`)}`;
        })()}
      </div>
</section>`;
  }
  if (full) h += owedSection(ow);
  h += list.map(a => {
    // Spending lives in Stats. Here each card shows what's in it, or what you owe on it.
    const b = bals[a.id], liab = isLiab(a);
    const today = b && b.cp.d === todayISO(), nm = esc(a.name);
    return `<div class="card-tile ${esc(a.kind || 'credit')}">
      <span class="stripe"></span>
      <div class="ct-top"><button class="ct-name" data-act="drill-acc" data-id="${esc(a.id)}" aria-label="${nm}: see transactions">${nm}${ICON.next}</button><span class="ct-l4">${a.last4 ? '•••• ' + esc(a.last4) : ''}</span><button class="icon-btn ct-pen" data-act="edit-card" data-id="${esc(a.id)}" aria-label="Edit ${nm}">${ICON.edit}</button></div>
      ${!full ? '' : b ? `<div class="ct-amt${!liab && b.v < 0 ? ' t-bad' : ''}">${money(shown(a, b.v))}</div>
      <div class="ct-meta${today ? ' ct-done' : ''}">${today ? `${liab ? 'Owed, checked' : 'Checked'} today` : `${liab ? 'Owed, checked' : 'Checked'} ${esc(fmtDate(b.cp.d).replace(/ \d{4}$/, ''))}`}</div>
      <div class="ct-acts"><button class="btn small ct-ok" data-act="bal-ok" data-id="${esc(a.id)}" aria-label="Confirm balance: your bank app shows the same, so mark it as checked today">Confirm</button><button class="btn small" data-act="bal" data-id="${esc(a.id)}">Update</button></div>`
      : `<p class="ct-meta ct-none">No balance yet. Add one to track what you ${liab ? 'owe on this card' : 'have in this account'}.</p>
      <div class="ct-acts"><button class="btn small ct-ok" data-act="bal" data-id="${esc(a.id)}">Add balance</button></div>`}
    </div>`;
  }).join('');
  h += `<button class="btn wide" data-act="new-card" style="margin-bottom:12px">Add a card</button>`;
  return h;
}

function vImport() {
  const I = S.imp;
  if (!accts().length) {
    return `<div class="empty"><b>Add a card first</b>Scanned transactions are filed under the card the statement belongs to.<div style="margin-top:14px"><button class="btn primary" data-act="new-card">Add a card</button></div></div>`;
  }
  if (I.status === 'password') {
    return `<div class="reading" style="text-align:left">
      <b>${esc(I.pw.name)} is password-protected</b>
      <p class="muted">Enter the statement password. It's only used to open the file on this phone and is never saved.</p>
      <input class="in" id="pdf-pw" type="password" autocomplete="off" aria-label="PDF password">
      ${I.pw.wrong ? '<div class="err">That password didn\'t work. Try again.</div>' : ''}
      <div class="sheet-actions" style="margin-top:12px"><button class="btn" data-act="pw-skip">Skip this file</button><button class="btn primary" data-act="pw-ok">Open</button></div></div>`;
  }
  if (I.status === 'reading') {
    return `<div class="reading"><div class="spin" aria-hidden="true"></div>
      <b id="imp-phase">${esc(I.phase || 'Reading…')}</b>
      <p class="muted">Everything is read on this phone.</p>
      <button class="btn" data-act="imp-stop">Stop</button></div>`;
  }
  if (I.status === 'review') return vReview();
  if (!accById(I.accountId)) I.accountId = accts()[0].id;
  let h = '';
  h += `<label class="drop" id="drop" for="imp-file">${ICON.upload}<b>Add screenshots or a PDF statement</b><span class="muted">Mix cards freely. The app sorts them out.</span>
      <input type="file" id="imp-file" accept="image/*,application/pdf,.pdf" multiple></label>`;
  if (I.files.length) {
    h += `<div class="thumbs">${I.files.map((f, i) => f.kind === 'pdf'
      ? `<div class="thumb pdf"><span class="pdf-badge">PDF</span><span class="pdf-name">${esc(f.name)}</span><button data-act="imp-remove" data-i="${i}" aria-label="Remove ${esc(f.name)}">×</button></div>`
      : `<div class="thumb"><img src="${esc(f.url)}" alt="Screenshot ${i + 1}"><button data-act="imp-remove" data-i="${i}" aria-label="Remove screenshot ${i + 1}">×</button></div>`).join('')}</div>`;
  }
  h += `<div class="field" style="margin-top:14px"><textarea class="in ta" id="imp-text" rows="2" aria-label="Transaction text" placeholder="Or paste text from your bank app">${esc(I.text || '')}</textarea></div>`;
  if (I.error) h += `<div class="err">${esc(I.error)}</div>`;
  h += `<button class="btn primary wide" id="imp-read-btn" data-act="imp-read" ${readCount() ? '' : 'disabled'}>${readLabel()}</button>`;
  h += `<div class="field scan-acc"><span>If the card isn't clear, use</span><select class="in" id="imp-acc">${accOptions(I.accountId)}</select></div>`;
  h += `<details class="why"><summary>How scanning works${CHEV}</summary><ul class="how"><li><span>1</span>Screenshot the transaction list in your bank app, or download the PDF e-statement.</li><li><span>2</span>The app reads the text on this phone and picks out each date, amount and merchant. Nothing is uploaded.</li><li><span>3</span>Check each line, fix anything off, and add them in one go. Your category fixes are remembered for next time.</li></ul></details>`;
  return h;
}
function readCount() { return S.imp.files.length + ((S.imp.text || '').trim() ? 1 : 0); }
function readLabel() {
  const n = readCount(), hasText = !!(S.imp.text || '').trim();
  return !n ? 'Add a file or paste text to start' : hasText && !S.imp.files.length ? 'Read pasted text' : `Read ${n} item${n === 1 ? '' : 's'}`;
}

function vReview() {
  const I = S.imp;
  let h = '';
  if (!I.rows.length) {
    const n = I.skipped.length, tops = I.skipped.filter(x => x.kind === 'topup').length;
    const moved = n ? `Left out ${n} ${tops === n ? 'wallet top-up' : tops ? 'top-up or card payment' : 'card payment'}${n === 1 ? '' : 's'}. ${n === 1 ? 'It moves' : 'They move'} money between your own accounts, so ${n === 1 ? "it isn't" : "they aren't"} spending. ` : '';
    h += `<div class="empty"><b>${n ? 'Nothing to add' : 'No transactions found'}</b>${moved}${I.notes ? esc(I.notes) + ' ' : ''}${n ? 'If something is missing, check' : 'Check'} the recognised text below, or add lines by hand.
      <div class="sheet-actions" style="margin-top:14px;justify-content:center"><button class="btn" data-act="imp-back">Back</button><button class="btn primary" data-act="rv-add">Add a line</button></div></div>`;
    h += vSource();
    return h;
  }
  const dupN = I.rows.filter(r => r.dup).length, lowN = I.rows.filter(r => r.conf === 'low' && !r.learned).length;
  const notes = [];
  if (I.notes) notes.push(esc(I.notes));
  const pays = I.skipped.filter(x => x.kind !== 'topup'), tops = I.skipped.filter(x => x.kind === 'topup');
  const xN = I.rows.filter(r => r.kind === 'xfer').length;
  if (xN) notes.push(`${xN} card payment${xN === 1 ? ' or top-up is a transfer' : 's or top-ups are transfers'}: they move money between your accounts and don't count as spending.`);
  if (pays.length) notes.push(`Left out ${pays.length} card payment${pays.length === 1 ? '' : 's'} (<span class="num">${money(pays.reduce((s, p) => s + p.amount, 0))}</span>), since paying the bill isn't spending.`);
  if (tops.length) notes.push(`Left out ${tops.length} wallet top-up${tops.length === 1 ? '' : 's'}.`);
  if ((pays.length || tops.length) && !Object.keys(balances()).length) notes.push('Add a balance in the Cards tab to record these as transfers.');
  if (dupN && !I.fromInbox) notes.push(`${dupN} line${dupN === 1 ? ' looks' : 's look'} already recorded and ${dupN === 1 ? 'is' : 'are'} unticked.`);
  if (lowN && !I.fromInbox) notes.push(`Categories shaded amber are ones the app didn't recognise.`);
  if (!I.fromInbox) notes.push('Compare amounts with your screenshot before adding.');
  if (notes.length) h += `<div class="note">${notes.join(' ')}</div>`;
  h += `<div class="rv-tools">
    <button class="btn small" data-act="rv-all">${I.rows.every(r => r.sel) ? 'Untick all' : 'Tick all'}</button>
    <select class="in" id="bulk-cat" aria-label="Set category for ticked"><option value="">Set category for ticked…</option>${catOptionsFor('ref', '')}</select>
  </div>`;
  h += `<div id="rv-list">${vGroups()}</div>`;
  h += `<button class="btn wide" data-act="rv-add" style="margin-top:4px">Add a missed line</button>`;
  h += `<div class="rv-foot" id="rv-foot">${vFoot()}</div>`;
  h += vSource();
  h += `<div class="sheet-actions" style="margin-top:12px"><button class="btn" data-act="imp-back">Back</button><button class="btn" data-act="imp-reset">Discard all</button></div>`;
  return h;
}
function vGroups() {
  const I = S.imp, groups = I.groups || [];
  if (I.fromInbox) return vInboxList();
  if (!groups.length) return I.rows.map(vRow).join('');
  return groups.map((g, gi) => {
    const idx = I.rows.map((r, i) => r.g === gi ? i : -1).filter(i => i >= 0);
    const skippedN = (g.skipped || []).length;
    const head = `<div class="grp-h">
        ${g.thumb ? `<img class="grp-thumb" src="${esc(g.thumb)}" alt="">` : ''}
        <div class="grp-info"><b>${esc(g.label)}</b><span class="muted">${g.auto ? 'Card matched by ' + esc(g.why) : g.inherited ? 'No card shown, so using the card from ' + esc(g.why) + '. Check it.' : accts().length > 1 ? "Couldn't tell the card. Pick it here." : ''}</span></div>
        <select class="in grp-acc${g.auto ? '' : ' unsure'}" data-g="${gi}" aria-label="Card for ${esc(g.label)}">${accOptions(g.acc)}</select>
      </div>`;
    const body = idx.length ? idx.map(i => vRow(I.rows[i], i)).join('')
      : `<p class="muted grp-empty">No transactions on this one${skippedN ? ` (left out ${skippedN} payment${skippedN === 1 ? '' : 's'} or top-up${skippedN === 1 ? '' : 's'})` : ', so nothing to add'}.</p>`;
    return `<section class="grp">${head}${body}</section>`;
  }).join('');
}
function vSource() {
  const I = S.imp;
  if (!I.source) return '';
  return `<div class="src"><button class="btn ghost small" data-act="rv-src">${I.showSource ? 'Hide' : 'Show'} ${I.fromInbox ? 'the emails' : 'recognised text'}</button>${I.showSource ? `<pre class="num">${esc(I.source)}</pre>` : ''}</div>`;
}
function vRow(r, i) {
  if (!r.open) return vLine(r, i);
  const isX = r.kind === 'xfer', isB = r.kind === 'back';
  const tags = [];
  if (isX) tags.push('<span class="tag acc">Transfer, not spending</span>');
  if (isB) tags.push('<span class="tag good">Payback, not income</span>');
  if (r.dup === 'ledger') tags.push('<span class="tag warn">Already in ledger?</span>');
  if (r.dup === 'batch') tags.push('<span class="tag warn">Appears twice</span>');
  if (r.learned) tags.push('<span class="tag acc">Remembered</span>');
  if (r.kind === 'ref') tags.push('<span class="tag good">Refund</span>');
  if (r.kind === 'inc') tags.push('<span class="tag good">Income</span>');
  if (r.dateGuess) tags.push('<span class="tag warn">Check date</span>');
  else if (r.dateCarried) tags.push('<span class="tag">Date from previous screenshot</span>');
  if (r.fx) tags.push(`<span class="tag warn">${esc(r.fx)} amount, check SGD</span>`);
  return `<div class="rv${r.sel ? '' : ' off'}${r.invalid ? ' invalid' : ''}" data-i="${i}">
    <div class="rv-check"><input type="checkbox" data-f="sel" ${r.sel ? 'checked' : ''} aria-label="Include ${esc(r.m)}"></div>
    <div class="rv-body">
      <div class="rv-l1">
        <input class="in" data-f="m" value="${esc(r.m)}" placeholder="Merchant" aria-label="Merchant">
        <div class="rv-amt"><span class="cur">${esc(cur())}</span><input class="in" data-f="amt" inputmode="decimal" value="${isFinite(r.amt) ? r.amt.toFixed(2) : ''}" placeholder="0.00" aria-label="Amount"></div>
      </div>
      <div class="rv-l2">
        <input class="in" type="date" data-f="d" value="${esc(r.d)}" aria-label="Date">
        <select class="in" data-f="kind" aria-label="Type">${kindOptions(r.kind, true)}</select>
        ${isX ? '' : isB ? `<select class="in" data-f="by" aria-label="Paid back by">${owerOptions(r.by || 'work')}</select>` : `<select class="in${r.conf === 'low' && !r.learned ? ' unsure' : ''}" data-f="cat" aria-label="Category">${catOptionsFor(r.kind, r.cat, r.d)}</select>`}
      </div>
      ${isX ? `<div class="rv-l3"><label><span>From</span><select class="in${r.from ? '' : ' unsure'}" data-f="from">${pickOptions(r.from)}</select></label><label><span>To</span><select class="in${r.to ? '' : ' unsure'}" data-f="to">${pickOptions(r.to)}</select></label></div>` : ''}
      ${isX ? '' : `<label class="rv-acc"><span>Card</span><select class="in" data-f="acc">${accOptions(r.acc)}</select></label>`}
      <button class="lnk rv-done" data-act="rv-open" data-i="${i}">Close</button>
      <div class="rv-meta">${tags.join('')}${r.raw ? `<span class="raw num">${esc(r.raw)}</span>` : ''}</div>
    </div></div>`;
}
function vFoot() {
  const sel = S.imp.rows.filter(r => r.sel);
  const net = sel.reduce((s, r) => s + (r.kind === 'exp' || r.kind === 'sp' ? (r.amt || 0) : r.kind === 'ref' ? -(r.amt || 0) : 0), 0);
  return `<div class="t"><span>${sel.length} of ${S.imp.rows.length} ticked</span><span class="num">${money(net)} spend</span></div>
    <button class="btn primary" data-act="imp-approve" ${sel.length ? '' : 'disabled'}>Add ${sel.length} to ledger</button>`;
}

/* ---------- import logic ---------- */
function addFiles(fileList) {
  let rejected = 0;
  Array.from(fileList || []).forEach(f => {
    if (f.type === 'application/pdf' || /\.pdf$/i.test(f.name || '')) { S.imp.files.push({ file: f, kind: 'pdf', name: f.name || 'Statement.pdf' }); return; }
    if (!(f.type || '').startsWith('image/') && !/\.(png|jpe?g|heic|heif|webp)$/i.test(f.name || '')) { rejected++; return; }
    S.imp.files.push({ file: f, kind: 'img', url: URL.createObjectURL(f) });
  });
  S.imp.error = rejected ? `${rejected} file${rejected === 1 ? " wasn't" : "s weren't"} added. Use screenshots or a PDF statement.` : '';
  render();
}
function setPhase(t) { S.imp.phase = t; const el = $('#imp-phase'); if (el) el.textContent = t; }

/* PDF statements (pdf.js, bundled) */
let pdfjsP = null;
function loadScript(src) {
  return new Promise((res, rej) => { const s = document.createElement('script'); s.src = src; s.onload = res; s.onerror = () => { s.remove(); rej(new Error('load ' + src)); }; document.head.appendChild(s); });
}
function loadPdfJs() {
  if (window.pdfjsLib) return Promise.resolve(window.pdfjsLib);
  if (!pdfjsP) pdfjsP = loadScript('lib/pdf.min.js').then(() => {
    window.pdfjsLib.GlobalWorkerOptions.workerSrc = 'lib/pdf.worker.min.js';
    return window.pdfjsLib;
  }).catch(e => { pdfjsP = null; throw e; });
  return pdfjsP;
}
async function pdfPages(pdfjs, file, password) {
  const data = new Uint8Array(await file.arrayBuffer());
  const doc = await pdfjs.getDocument({ data, password, isEvalSupported: false, disableFontFace: true, verbosity: 0 }).promise;
  try {
    const pages = [];
    for (let p = 1; p <= Math.min(doc.numPages, 40); p++) {
      const page = await doc.getPage(p);
      const tc = await page.getTextContent();
      const rows = [];
      tc.items.forEach(it => {
        const s = it.str; if (!s || !s.trim()) return;
        const x = it.transform[4], y = it.transform[5];
        let r = rows.find(r => Math.abs(r.y - y) < 3);
        if (!r) { r = { y, items: [] }; rows.push(r); }
        r.items.push({ x, s: s.trim() });
      });
      rows.sort((a, b) => b.y - a.y);
      pages.push(rows.map(r => r.items.sort((a, b) => a.x - b.x).map(i => i.s).join('   ')).join('\n'));
      page.cleanup();
    }
    return pages;
  } finally { doc.destroy(); }
}
function askPassword(name, wrong) {
  return new Promise(res => {
    S.imp.pw = { name, wrong }; S.imp.pwResolve = res; S.imp.status = 'password';
    render();
    setTimeout(() => { const i = $('#pdf-pw'); if (i) i.focus(); }, 60);
  });
}
function answerPassword(v) {
  const r = S.imp.pwResolve; S.imp.pwResolve = null; S.imp.status = 'reading'; render();
  if (r) r(v);
}
async function openPdf(f) {
  let pdfjs;
  try { pdfjs = await loadPdfJs(); } catch (e) { throw { code: 'pdf_lib' }; }
  let password;
  for (;;) {
    try { return await pdfPages(pdfjs, f.file, password); }
    catch (e) {
      if (e && e.name === 'PasswordException') {
        const pw = await askPassword(f.name, password !== undefined);
        if (pw === null || S.imp.stopped) return null;
        password = pw; continue;
      }
      throw { code: 'pdf_bad', name: f.name };
    }
  }
}

/* On-device text recognition (Tesseract, bundled) */
let ocrP = null, ocrW = null, ocrSeq = 0;
const ocrPending = {};
function ocrCall(msg, transfer) {
  return new Promise((res, rej) => { const id = ++ocrSeq; ocrPending[id] = { res, rej }; ocrW.postMessage(Object.assign({ id }, msg), transfer || []); });
}
function simdSupported() {
  try { return WebAssembly.validate(new Uint8Array([0, 97, 115, 109, 1, 0, 0, 0, 1, 5, 1, 96, 0, 1, 123, 3, 2, 1, 0, 10, 10, 1, 8, 0, 65, 0, 253, 15, 253, 98, 11])); } catch (e) { return false; }
}
function initOcr() {
  if (ocrP) return ocrP;
  ocrP = (async () => {
    const base = new URL('lib/', document.baseURI).href;
    const coreUrl = base + (simdSupported() ? 'tesseract-core-simd-lstm.wasm.js' : 'tesseract-core-lstm.wasm.js');
    const r = await fetch(base + 'eng.traineddata');
    if (!r.ok) throw new Error('language data ' + r.status);
    const buf = await r.arrayBuffer();
    ocrW = new Worker('ocr-worker.js');
    ocrW.onmessage = e => { const p = ocrPending[e.data.id]; if (!p) return; delete ocrPending[e.data.id]; if (e.data.ok) p.res(e.data); else p.rej(new Error(e.data.error)); };
    ocrW.onerror = e => { Object.keys(ocrPending).forEach(k => { ocrPending[k].rej(new Error((e && e.message) || 'worker error')); delete ocrPending[k]; }); };
    await ocrCall({ type: 'init', coreUrl, lang: buf }, [buf]);
  })().catch(e => { ocrP = null; if (ocrW) { ocrW.terminate(); ocrW = null; } console.warn('[snapledger] text reader failed to start', e); throw e; });
  return ocrP;
}
async function prepImage(file, opt) {
  opt = opt || {};
  const bmp = await createImageBitmap(file);
  let scale = opt.scale || (bmp.width < 900 ? 2 : 1);
  const maxPx = 16e6;
  if (bmp.width * bmp.height * scale * scale > maxPx) scale = Math.sqrt(maxPx / (bmp.width * bmp.height));
  const c = document.createElement('canvas');
  c.width = Math.round(bmp.width * scale); c.height = Math.round(bmp.height * scale);
  const g = c.getContext('2d', { willReadFrequently: true });
  g.drawImage(bmp, 0, 0, c.width, c.height);
  if (bmp.close) bmp.close();
  const im = g.getImageData(0, 0, c.width, c.height), d = im.data;
  // Grey, flip dark mode to dark-on-light, then stretch contrast so coloured and grey text stays dark.
  let sum = 0;
  const n = d.length / 4;
  for (let i = 0; i < d.length; i += 4) { const l = 0.299 * d[i] + 0.587 * d[i + 1] + 0.114 * d[i + 2]; d[i] = l; sum += l; }
  const dark = sum / n < 110;
  const hist = new Uint32Array(256);
  for (let i = 0; i < d.length; i += 4) { if (dark) d[i] = 255 - d[i]; hist[d[i] | 0]++; }
  let acc = 0, lo = 0, hi = 255;
  for (let v = 0; v < 256; v++) { acc += hist[v]; if (acc >= n * 0.02) { lo = v; break; } }
  acc = 0;
  for (let v = 255; v >= 0; v--) { acc += hist[v]; if (acc >= n * 0.35) { hi = v; break; } }
  if (hi - lo < 20 || opt.raw) { lo = 0; hi = 255; }
  const lut = new Uint8ClampedArray(256);
  for (let v = 0; v < 256; v++) { const t = Math.min(1, Math.max(0, (v - lo) / (hi - lo))); lut[v] = 255 * Math.pow(t, opt.gamma || 2.2); }
  for (let i = 0; i < d.length; i += 4) { const v = lut[d[i] | 0]; d[i] = d[i + 1] = d[i + 2] = v; }
  g.putImageData(im, 0, 0);
  const blob = await new Promise(r => c.toBlob(r, 'image/png'));
  c.width = c.height = 0;
  return new Uint8Array(await blob.arrayBuffer());
}
function tsvToText(tsv) {
  const words = [];
  String(tsv || '').split('\n').forEach(line => {
    const p = line.split('\t');
    if (p.length < 12 || p[0] !== '5') return;
    const t = p.slice(11).join(' ').trim(); if (!t) return;
    words.push({ x: +p[6], y: +p[7], w: +p[8], h: +p[9], t });
  });
  words.sort((a, b) => (a.y + a.h / 2) - (b.y + b.h / 2));
  const rows = [];
  words.forEach(wd => {
    const cy = wd.y + wd.h / 2, r = rows[rows.length - 1];
    if (r && Math.abs(cy - r.cy) < Math.max(r.h, wd.h) * 0.6) { r.items.push(wd); r.cy = (r.cy * (r.items.length - 1) + cy) / r.items.length; r.h = Math.max(r.h, wd.h); }
    else rows.push({ cy, h: wd.h, items: [wd] });
  });
  return rows.map(r => {
    r.items.sort((a, b) => a.x - b.x);
    let s = '', prev = null;
    r.items.forEach(wd => { if (prev) s += (wd.x - (prev.x + prev.w)) > r.h * 1.5 ? '     ' : ' '; s += wd.t; prev = wd; });
    return s;
  }).join('\n');
}

async function readStatements() {
  const I = S.imp;
  const pasted = (I.text || '').trim();
  if (!(I.files.length || pasted)) return;
  lsSet('snapledger:lastCard', I.accountId);
  const pdfs = I.files.filter(f => f.kind === 'pdf'), imgs = I.files.filter(f => f.kind === 'img');
  I.status = 'reading'; I.error = ''; I.stopped = false; I.phase = 'Getting ready…'; I.source = ''; I.showSource = false;
  render();
  const blocks = [], notes = [];
  const stopCheck = () => { if (I.stopped) throw { code: 'cancelled' }; };
  try {
    if (pasted) blocks.push({ label: 'Pasted text', text: pasted });
    for (const f of pdfs) {
      stopCheck();
      setPhase(`Opening ${f.name}`);
      const pages = await openPdf(f);
      stopCheck();
      if (!pages) { notes.push(`Skipped ${f.name}.`); continue; }
      if (!pages.join('').replace(/\s/g, '').length) { notes.push(`${f.name} has no text layer (it may be a scanned image), so use screenshots for it.`); continue; }
      blocks.push({ label: f.name, text: pages.map((p, i) => `--- page ${i + 1} ---\n${p}`).join('\n') });
    }
    if (imgs.length) {
      setPhase('Loading the text reader…');
      try { await initOcr(); } catch (e) { throw { code: 'ocr_init' }; }
      for (let i = 0; i < imgs.length; i++) {
        stopCheck();
        setPhase(`Reading screenshot ${i + 1} of ${imgs.length}`);
        let r;
        try { const bytes = await prepImage(imgs[i].file); r = await ocrCall({ type: 'rec', image: bytes.buffer, psm: 11 }, [bytes.buffer]); }
        catch (e) { console.warn('[snapledger] text recognition failed', e); throw { code: 'ocr_fail', n: i + 1 }; }
        blocks.push({ label: `Screenshot ${i + 1}`, text: tsvToText(r.tsv), thumb: imgs[i].url });
      }
    }
    stopCheck();
    setPhase('Picking out transactions…');
    const hasCat = id => !!catById(id);
    const hints = st().acctHints || {};
    // Screenshots are read in the order you picked them. When one continues the list from the
    // screenshot before it (same card), it starts under that screenshot's last date heading.
    let prev = null;
    const results = blocks.map(b => {
      const det = SnapParse.detectAccount(b.text, accts(), hints);
      // No card visible at all (scrolled past the header): assume it continues the previous screenshot.
      if (!det.found && prev && prev.acc && b.thumb && prev.thumb && !det.signals.last4.length) det.found = { id: prev.acc, why: prev.label, inherited: true };
      const acc = det.found ? det.found.id : null;
      const sameScreen = prev && b.thumb && prev.thumb && (acc ? acc === prev.acc : (!prev.acc && det.signals.headKey && det.signals.headKey === prev.headKey));
      const res = SnapParse.parse(b.text, { hasCat, rules: st().rules || {}, today: todayISO(), startDate: sameScreen ? prev.lastDate : null });
      prev = { acc, label: b.label, headKey: det.signals.headKey, lastDate: res.lastDate || (sameScreen ? prev.lastDate : null), thumb: !!b.thumb };
      return Object.assign(res, { label: b.label, thumb: b.thumb || '', found: det.found, signals: det.signals });
    });
    I.source = blocks.map(b => `=== ${b.label} ===\n${b.text}`).join('\n\n');
    buildRows(results, notes);
  } catch (e) {
    I.status = 'idle';
    const code = e && e.code;
    if (code === 'cancelled') I.error = '';
    else if (code === 'pdf_lib') I.error = "Couldn't load the PDF reader. Open the app once while online so it can finish downloading, then try again.";
    else if (code === 'pdf_bad') I.error = `Couldn't open ${e.name}. Check it's a statement PDF, or use screenshots instead.`;
    else if (code === 'ocr_init') I.error = "Couldn't start the text reader. Open the app once while online so it can finish downloading, then try again.";
    else if (code === 'ocr_fail') I.error = `Couldn't read screenshot ${e.n}. Try a sharper screenshot, or remove it and try the rest.`;
    else { console.warn('[snapledger] read failed', e); I.error = 'Something went wrong reading that. Try again.'; }
  }
  I.phase = '';
  render();
}
function fallbackCat(type) { return type === 'inc' ? (catById('cashback') ? 'cashback' : firstCat('inc')) : (catById('other') ? 'other' : firstCat('exp')); }
const dayDiff = (a, b) => Math.abs((new Date(a + 'T00:00:00') - new Date(b + 'T00:00:00')) / 864e5);
function buildRows(results, notes) {
  const I = S.imp;
  const rows = [], skipped = [], groups = [];
  const today = todayISO(), bals = balances();
  results.forEach((res, gi) => {
    const acc = res.found && accById(res.found.id) ? res.found.id : I.accountId;
    const left = [];
    // Card payments and top-ups come in as transfers once either side has a balance you track.
    res.skipped.forEach(p => {
      const a = accById(acc), wallet = id => !!(accById(id) && accById(id).kind === 'wallet'), isW = wallet(acc);
      // Top-ups go into the wallet, and send-backs come out of it. Card payments go into the card.
      const dirIn = p.kind === 'topup' ? (isW ? !p.back : !!p.back) : (p.kind === 'payment' && isLiab(a)) || !!p.credit;
      const other = p.kind === 'topup' && !isW ? suggestTo(acc, p.raw, 'topup') : dirIn ? suggestFrom(acc) : suggestTo(acc, p.raw, p.kind);
      // A top-up only moves money if a wallet is on one side. Otherwise it's inside one account.
      if (p.kind === 'topup' && !isW && !wallet(other)) { left.push(p); return; }
      if (!(p.amount > 0) || !(bals[acc] || bals[other])) { left.push(p); return; }
      rows.push({ g: gi, sel: true, d: p.date || today, dateGuess: !p.date || p.dateGuessed, dateCarried: !!p.dateCarried, m: p.kind === 'topup' ? 'Top-up' : 'Card payment', raw: p.raw, amt: p.amount, kind: 'xfer', dir: dirIn ? 'in' : 'out', from: dirIn ? other : acc, to: dirIn ? acc : other, cat: fallbackCat('exp'), acc, conf: 'high', learned: false, fx: '', dup: false });
    });
    groups.push({ label: res.label, thumb: res.thumb, acc, why: res.found ? res.found.why : '', auto: !!res.found && !res.found.inherited, inherited: !!(res.found && res.found.inherited), signals: res.signals, skipped: left });
    skipped.push(...left);
    res.transactions.forEach(t => {
      if (!(t.amount > 0)) return;
      // A merchant remembered under Special Spending comes in as Special Spending, but never under a trip.
      let kind = t.kind, cat = t.cat, conf = t.how === 'none' ? 'low' : 'high';
      if (kind === 'exp' && isOutside(cat) && !hasDates(catById(cat))) kind = 'sp';
      if (!catFits(kind, cat)) { cat = fallbackCat(kind === 'inc' ? 'inc' : 'exp'); conf = 'low'; }
      rows.push({ g: gi, sel: true, d: t.date || today, dateGuess: !t.date || t.dateGuessed, dateCarried: !!t.dateCarried, m: t.merchant || 'Unnamed', raw: t.raw, amt: t.amount, kind, cat, acc, conf, learned: conf === 'high' && t.how === 'learned', fx: t.fx || '', dup: false });
    });
  });
  I.rows = rows; I.groups = groups; I.skipped = skipped; I.notes = notes.join(' '); I.status = 'review';
  markDuplicates();
}
// Unticks lines seen twice across overlapping screenshots, or already in the ledger
// (same card and amount, same day, or within 3 days for pending charges that post later).
function markDuplicates() {
  const I = S.imp, seen = new Set(), xs = [];
  I.rows.forEach(r => {
    const wasDup = r.dup;
    r.dup = false;
    if (!(r.amt > 0) || !r.raw) { if (wasDup && !r.dup) r.sel = true; return; }
    if (r.kind === 'xfer') {
      // The same payment often shows on both the card and the bank screen, a few days apart.
      const near = t => Math.abs(t.amt - r.amt) < 0.005 && dayDiff(t.d, r.d) <= 5;
      if (xs.some(x => near(x) && x.from === r.from && x.to === r.to)) r.dup = 'batch';
      else {
        xs.push(r);
        const months = [ymOf(r.d), addMonths(ymOf(r.d), -1), addMonths(ymOf(r.d), 1)];
        if (months.some(ym => monthTx(ym).some(t => t.type === 'xfer' && near(t) && (r.dir === 'in' ? t.to === r.to : t.acc === r.from)))) r.dup = 'ledger';
      }
      if (r.dup && !wasDup) r.sel = false;
      if (!r.dup && wasDup) r.sel = true;
      return;
    }
    const key5 = SnapParse.normKey(r.raw).slice(0, 5);
    const k = [r.acc, r.d, r.amt, r.kind, key5].join('|');
    if (seen.has(k)) r.dup = 'batch';
    else {
      seen.add(k);
      const signed = r.kind === 'ref' ? -r.amt : r.amt, type = r.kind === 'inc' ? 'inc' : r.kind === 'back' ? 'back' : 'exp';
      const months = [ymOf(r.d), addMonths(ymOf(r.d), -1), addMonths(ymOf(r.d), 1)];
      const hit = months.some(ym => monthTx(ym).some(t => t.acc === r.acc && t.type === type && Math.abs(t.amt - signed) < 0.005 &&
        (t.d === r.d || (dayDiff(t.d, r.d) <= 3 && SnapParse.normKey(t.raw || t.m).slice(0, 5) === key5))));
      if (hit) r.dup = 'ledger';
    }
    if (r.dup && !wasDup) r.sel = false;
    if (!r.dup && wasDup) r.sel = true;
  });
}
function addBlankRow() {
  const I = S.imp, last = I.rows[I.rows.length - 1];
  if (!I.groups || !I.groups.length) I.groups = [{ label: 'Added by hand', thumb: '', acc: I.accountId, why: '', auto: false, signals: null, skipped: [] }];
  const g = last ? last.g : I.groups.length - 1;
  I.rows.push({ g, sel: true, d: last ? last.d : todayISO(), dateGuess: false, m: '', raw: '', amt: NaN, kind: 'exp', cat: fallbackCat('exp'), acc: I.groups[g].acc, conf: 'high', learned: false, fx: '', dup: false, open: true, look: false });
  render();
  const inputs = document.querySelectorAll('.rv [data-f="m"]');
  if (inputs.length) inputs[inputs.length - 1].focus();
}
function approveRows() {
  const I = S.imp;
  let bad = 0;
  I.rows.forEach(r => {
    const where = r.kind === 'xfer' ? accById(r.from) && accById(r.to) && r.from !== r.to : r.kind === 'back' ? accById(r.acc) : accById(r.acc) && catFits(r.kind, r.cat);
    r.invalid = r.sel && (!(r.amt > 0) || !/^\d{4}-\d{2}-\d{2}$/.test(r.d) || !where); if (r.invalid) { bad++; r.open = true; }
  });
  if (bad) { render(); toast(`Fix ${bad} highlighted line${bad === 1 ? '' : 's'} first: each needs a date, an amount above zero, and a card and category (or both accounts for a transfer).`); return; }
  const sel = I.rows.filter(r => r.sel), src = I.fromInbox ? 'email' : 'scan', fromInbox = I.fromInbox;
  const touched = {}, count = {};
  const rules = st().rules || (st().rules = {});
  sel.forEach(r => {
    const ym = ymOf(r.d);
    if (!mo()[ym]) mo()[ym] = { month: ym, txns: [] };
    touched[ym] = 1; count[ym] = (count[ym] || 0) + 1;
    if (r.kind === 'xfer') {
      mo()[ym].txns.push(paidIfAhead({ id: newId(), d: r.d, amt: round2(r.amt), type: 'xfer', acc: r.from, to: r.to, cat: '', m: (r.m || '').trim().slice(0, 60) || 'Transfer', raw: r.raw, src, t: Date.now() }));
      rememberPayFrom(r.from, r.to);
      return;
    }
    if (r.kind === 'back') {
      mo()[ym].txns.push(paidIfAhead({ id: newId(), d: r.d, amt: round2(r.amt), type: 'back', acc: r.acc, by: r.by || 'work', cat: '', m: (r.m || '').trim().slice(0, 60), raw: r.raw, src, t: Date.now() }));
      return;
    }
    const m = (r.m || '').trim().slice(0, 60) || catName(r.cat);
    mo()[ym].txns.push(paidIfAhead({ id: newId(), d: r.d, amt: round2(r.kind === 'ref' ? -r.amt : r.amt), type: r.kind === 'inc' ? 'inc' : 'exp', acc: r.acc, cat: r.cat, m, raw: r.raw, src, t: Date.now() }));
    // Remember the merchant for next time, but not under a trip: that's only for its dates.
    const k = SnapParse.normKey(r.raw);
    if (k && !hasDates(catById(r.cat))) { delete rules[k]; rules[k] = { c: r.cat, m }; }
  });
  const keys = Object.keys(rules);
  if (keys.length > 800) keys.slice(0, keys.length - 800).forEach(k => delete rules[k]);
  // Remember which card each screen belonged to, so the next scan picks it automatically.
  const hints = st().acctHints || (st().acctHints = {});
  (I.groups || []).forEach((g, gi) => {
    const used = sel.filter(r => r.g === gi);
    if (!used.length || !g.signals) return;
    const acc = used[0].acc;
    (g.signals.last4 || []).forEach(n => { hints['n:' + n] = acc; });
    if (g.signals.headKey) hints['h:' + g.signals.headKey] = acc;
  });
  const hk = Object.keys(hints);
  if (hk.length > 200) hk.slice(0, hk.length - 200).forEach(k => delete hints[k]);
  Object.keys(touched).forEach(saveMonth);
  saveSettings();
  const topYm = Object.entries(count).sort((a, b) => b[1] - a[1])[0][0];
  resetImport();
  if (fromInbox) inboxDone(fromInbox);
  S.tab = 'ledger'; S.month = topYm; S.filterAcc = null; S.filterCat = null;
  render();
  window.scrollTo(0, 0);
  const spend = round2(sel.reduce((n, r) => n + (r.kind === 'exp' || r.kind === 'sp' ? r.amt : r.kind === 'ref' ? -r.amt : 0), 0)), xN = sel.filter(r => r.kind === 'xfer').length;
  celebrate({
    badge: `+${sel.length} added${S.demo ? ' (example)' : ''}`,
    title: S.demo ? 'Added to the example ledger' : 'Added to your ledger',
    sub: [`${sel.length} ${sel.length === 1 ? 'entry' : 'entries'}`, Math.abs(spend) > 0.004 ? `${money(spend)} spent` : '', xN ? `${xN} transfer${xN === 1 ? '' : 's'}` : '', S.demo ? 'not saved' : ''].filter(Boolean).join(' · ')
  }, `Added ${sel.length} transaction${sel.length === 1 ? '' : 's'}${S.demo ? ' to the example ledger (not saved)' : ''}.`);
}
function resetImport() {
  S.imp.files.forEach(f => { if (f.url) try { URL.revokeObjectURL(f.url); } catch (e) {} });
  Object.assign(S.imp, { files: [], text: '', status: 'idle', rows: [], skipped: [], notes: '', error: '', phase: '', source: '', showSource: false, fromInbox: null });
}

/* ---------- payments from email ----------
   A small script in your own Google account (email-inbox.gs) reads your banks' alert emails and
   passes their text to this phone when asked with this phone's secret key. The link and key are
   stored on this phone in their own slot, never in a backup. Payments wait here until you add or
   discard them on the review screen, and each email only ever comes in once. */
const INBOX_GAP = 2 * 60 * 1000, INBOX_OVERLAP = 15 * 60, INBOX_FIRST = 3 * 86400;
const inboxOn = () => !S.demo && !!(S.inbox && S.inbox.url && S.inbox.key);
// Your own photo for the success screen: a small square kept on this phone only, never in backups.
function savePhoto() { if (S.mode === 'device') enqueue(() => IDB.set('photo', S.photo || null)); }
async function readPhoto(file) {
  try {
    const url = URL.createObjectURL(file);
    const img = await new Promise((res, rej) => { const i = new Image(); i.onload = () => res(i); i.onerror = rej; i.src = url; });
    // A centred square, nudged up a little since faces sit high in most portraits.
    const w = img.naturalWidth, h = img.naturalHeight, side = Math.min(w, h), c = document.createElement('canvas');
    c.width = c.height = 360;
    c.getContext('2d').drawImage(img, (w - side) / 2, (h - side) * 0.4, side, side, 0, 0, 360, 360);
    URL.revokeObjectURL(url);
    S.photo = c.toDataURL('image/jpeg', 0.86);
  } catch (e) { toast("Couldn't open that photo. Try another one."); return; }
  savePhoto(); st().celebrate = 'photo'; delete st().bunny; saveSettings(); renderSheet();
  celebrate({ badge: 'Hello!', title: 'Hello!', sub: 'This is how adding entries will look.' });
}
function saveInbox() { if (S.mode === 'device' && !S.demo) { const snap = S.inbox ? clone(S.inbox) : null; enqueue(() => IDB.set('inbox', snap)); } }
function newKey() { const b = new Uint8Array(24); crypto.getRandomValues(b); return Array.from(b, x => x.toString(16).padStart(2, '0')).join(''); }
let inboxScript = '';
function loadInboxScript() {
  return inboxScript ? Promise.resolve(inboxScript) : fetch('email-inbox.gs', { cache: 'no-cache' }).then(r => r.ok ? r.text() : Promise.reject(new Error('script'))).then(t => (inboxScript = t));
}
const filledScript = t => t.replace('__SNAP_LEDGER_KEY__', S.inbox.key);
async function copyInboxScript() {
  if (S.demo) { toast('Start your ledger first.'); return; }
  if (!S.inbox) S.inbox = { url: '', key: '', since: 0, seen: {}, pending: [] };
  if (!S.inbox.key) { S.inbox.key = newKey(); saveInbox(); }
  try {
    const cb = navigator.clipboard;
    if (inboxScript && cb && cb.writeText) await cb.writeText(filledScript(inboxScript));
    else if (cb && window.ClipboardItem) await cb.write([new ClipboardItem({ 'text/plain': loadInboxScript().then(t => new Blob([filledScript(t)], { type: 'text/plain' })) })]);
    else throw new Error('clipboard');
    if (S.sheet) { S.sheet.ibCopied = true; renderSheet(); }
    toast('Script copied. Paste it into a new project on script.google.com.');
  } catch (e) {
    try { await loadInboxScript(); } catch (x) { toast("Couldn't load the script. Check you're online and try again."); return; }
    if (S.sheet) { S.sheet.ibShow = true; renderSheet(); const ta = $('#ib-script'); if (ta) { ta.focus(); ta.select(); } }
    toast("Couldn't copy it automatically. Select the script below and copy it.");
  }
}
async function connectInbox() {
  const v = (($('#ib-url') || {}).value || '').trim();
  if (!/^https:\/\/script\.google\.com\/(a\/[^/]+\/)?macros\/s\/[\w-]+\/exec\b/.test(v)) return flagField('ib-url', 'Paste the Web app URL. It starts with https://script.google.com/macros/s/ and ends with /exec.');
  if (!S.inbox || !S.inbox.key) { toast('Copy the setup script first, so it has your key.'); return; }
  Object.assign(S.inbox, { url: v.replace(/[?#].*$/, ''), since: Math.floor(Date.now() / 1000) - INBOX_FIRST, seen: {}, pending: S.inbox.pending || [], error: '' });
  saveInbox();
  toast('Connecting…');
  const r = await checkInbox(true);
  if (S.sheet && S.sheet.kind === 'settings') renderSheet();
  if (r.ok) toast(r.found ? `Connected. Found ${r.found} payment email${r.found === 1 ? '' : 's'} from the last 3 days.` : 'Connected. No payment emails from the last 3 days.');
  else toast(inboxProblem());
}
function inboxProblem() {
  const e = S.inbox && S.inbox.error;
  return e === 'key' ? "The Google script doesn't have this phone's key. Copy the setup script again, paste it over the old one and deploy a new version."
    : e === 'net' ? "Couldn't reach your Google script. Check you're online, and that the deployment is set so Anyone can access it." : '';
}
// Asks the script for bank emails since the last check. On its own it runs at most every couple of minutes.
async function checkInbox(manual) {
  const ib = S.inbox;
  if (!inboxOn() || S.inboxBusy) return { ok: false };
  if (!manual && ((!ib.error && Date.now() - (ib.lastTry || 0) < INBOX_GAP) || navigator.onLine === false)) return { ok: false };
  S.inboxBusy = true; ib.lastTry = Date.now();
  let res = { ok: false, found: 0 };
  try {
    const since = ib.since || Math.floor(Date.now() / 1000) - INBOX_FIRST;
    const ctl = typeof AbortController === 'function' ? new AbortController() : null, timer = setTimeout(() => { if (ctl) ctl.abort(); }, 30000);
    let j;
    try { const r = await fetch(`${ib.url}?key=${encodeURIComponent(ib.key)}&since=${since}`, { cache: 'no-store', signal: ctl ? ctl.signal : undefined }); j = await r.json(); }
    catch (e) { throw { code: 'net' }; }
    finally { clearTimeout(timer); }
    if (!j || j.error === 'key') throw { code: 'key' };
    if (!Array.isArray(j.items)) throw { code: 'net' };
    const old = Math.floor(Date.now() / 1000) - 40 * 86400;
    ib.seen = ib.seen || {}; ib.pending = ib.pending || [];
    Object.keys(ib.seen).forEach(id => { if (ib.seen[id] < old) delete ib.seen[id]; });
    let found = 0, other = 0;
    j.items.forEach(x => {
      if (!x || !x.id || ib.seen[x.id]) return;
      ib.seen[x.id] = Math.floor(Date.parse(x.at) / 1000) || j.now || 1;
      const p = SnapParse.parseAlert(x);
      if (!p) { other++; return; }
      ib.pending.push(Object.assign(p, { id: x.id, at: x.at, text: String(x.text || '').trim().slice(0, 3000) }));
      found++;
    });
    if (j.now) ib.since = Math.max(since, j.now - INBOX_OVERLAP);
    Object.assign(ib, { lastOk: Date.now(), error: '', fails: 0, lastFound: found, lastOther: other });
    res = { ok: true, found, other };
  } catch (e) {
    // A check cut short because the app is reloading (an update) or closing isn't a failure.
    if (S.leaving) { S.inboxBusy = false; return res; }
    ib.error = e && e.code === 'key' ? 'key' : 'net';
    ib.fails = (ib.fails || 0) + 1;
  }
  S.inboxBusy = false;
  saveInbox();
  renderBanner();
  return res;
}
function inboxDone(ids) {
  if (!S.inbox) return;
  const gone = new Set(ids);
  S.inbox.pending = (S.inbox.pending || []).filter(p => !gone.has(p.id));
  saveInbox(); renderBanner();
}
// Puts the waiting payments on the usual review screen, one group per bank, with the card worked
// out from the email (or the card you picked for that bank's emails last time).
function reviewInbox() {
  const ib = S.inbox, I = S.imp;
  if (!inboxOn() || !ib.pending.length) return;
  if (I.status !== 'idle' || I.files.length || (I.text || '').trim()) { S.tab = 'import'; render(); toast("Finish or discard the scan that's open first."); return; }
  if (!accById(I.accountId)) I.accountId = (accts()[0] || {}).id;
  const hints = st().acctHints || {}, rules = st().rules || {}, hasCat = id => !!catById(id), bySrc = {};
  // One group per bank and card, so each card's payments land on that card.
  ib.pending.forEach(p => { const g = p.src + (p.card ? ':' + p.card : ''); (bySrc[g] = bySrc[g] || []).push(p); });
  const results = Object.keys(bySrc).map(g => {
    const ps = bySrc[g], hk = 'mail:' + g, label = ps[0].label + (ps[0].card ? ' ••' + ps[0].card : '');
    let found = SnapParse.detectAccount(ps[0].accText || '', accts(), hints).found;
    // PayLah! goes to an account named PayLah, or else the DBS bank account it's part of.
    if (!found && ps[0].src === 'paylah') {
      const a = accts().find(x => /pay\s*lah/i.test(x.name + ' ' + (x.match || ''))) || accts().find(x => x.kind === 'debit' && /\b(dbs|posb)\b/i.test(x.name));
      if (a) found = { id: a.id, why: /pay\s*lah/i.test(a.name + ' ' + (a.match || '')) ? 'name "PayLah"' : 'your DBS account' };
    }
    if (hints['h:' + hk] && accById(hints['h:' + hk])) found = { id: hints['h:' + hk], why: `the ${label} emails you added before` };
    const transactions = [], skipped = [];
    ps.forEach(p => {
      const base = { date: p.date, dateGuessed: !p.date, raw: p.raw, amount: p.amount };
      if (p.kind === 'topup') { skipped.push(Object.assign(base, { kind: 'topup', credit: true })); return; }
      const c = SnapParse.categorise(p.raw, { rules, hasCat });
      transactions.push(Object.assign(base, { merchant: c.merchant, kind: p.kind, cat: p.kind === 'inc' ? null : c.cat, how: p.kind === 'inc' ? 'none' : c.how, fx: p.fx || '' }));
    });
    return { label: `${label} emails`, thumb: '', found, signals: { last4: [], headKey: hk }, transactions, skipped };
  });
  buildRows(results, []);
  I.fromInbox = ib.pending.map(p => p.id);
  I.source = ib.pending.map(p => `=== ${p.label} email, ${new Date(p.at).toLocaleString('en-SG', { day: 'numeric', month: 'short', hour: 'numeric', minute: '2-digit' })} ===\n${p.text}`).join('\n\n');
  I.showSource = false;
  S.tab = 'import'; S.budgetEdit = false;
  render(); window.scrollTo(0, 0);
}
const agoText = ms => { const m = Math.round((Date.now() - ms) / 60000); return m < 1 ? 'just now' : m < 60 ? `${m} min ago` : m < 1440 ? `${Math.round(m / 60)} h ago` : new Date(ms).toLocaleDateString('en-SG', { day: 'numeric', month: 'short' }); };
function inboxSettings(s) {
  const ib = S.inbox;
  let h = '<div class="sub-h" id="ib-sec">Payments from email</div>';
  if (S.demo) return h + '<p class="muted" style="font-size:13px">Start your ledger first, then connect your email here.</p>';
  if (inboxOn()) {
    const stuck = ib.error === 'key' || (ib.error === 'net' && (ib.fails || 0) >= 3);
    const status = ib.error === 'key' ? '<span class="t-bad">Key doesn\'t match</span>' : stuck ? '<span class="t-warn">Couldn\'t reach it</span>' : '<span class="t-good">Connected</span>';
    h += `<div class="kv"><span>Status</span><span>${status}</span></div>
      <div class="kv"><span>Last checked</span><span>${ib.lastOk ? esc(agoText(ib.lastOk)) : 'Not yet'}</span></div>
      ${ib.pending.length ? `<div class="kv"><span>Waiting for you</span><span>${ib.pending.length} <button class="btn ghost small" data-act="ib-review">Review</button></span></div>` : ''}
      ${stuck ? `<p class="err" style="font-size:13px">${esc(inboxProblem())}</p>` : ib.error === 'net' ? '<p class="muted" style="font-size:13px">The last check didn\'t get through, so it tries again next time you open the app.</p>' : ''}
      <p class="muted" style="font-size:13px">Reads DBS card, PayLah! and Citi card alerts for now. It checks whenever you open the app. You check each payment before it's added.</p>
      <div class="sheet-actions"><button class="btn" data-act="ib-check">Check now</button><button class="btn danger" data-act="ib-off">Disconnect</button></div>
      <button class="btn ghost small wide" data-act="ib-copy" style="margin-top:6px">Copy the setup script again</button>`;
  } else {
    h += `<p class="muted" style="font-size:13px;margin-top:0">Bring in payments from your bank's alert emails, without typing. It reads DBS card, PayLah! and Citi card alerts for now. A small script in your own Google account reads only your banks' emails and passes them to this phone. You check each payment before it's added.</p>
      <ul class="how ib-steps">
        <li><span>1</span><div><p><b>Copy the setup script.</b> It includes a private key for this phone.</p><button class="btn small${s.ibCopied ? '' : ' primary'}" data-act="ib-copy">${s.ibCopied ? 'Copied. Copy again' : 'Copy setup script'}</button></div></li>
        <li><span>2</span><div><p><b>Paste it into a new project</b> at script.google.com, replacing what's there. On iPhone, open it in Safari and tap <b>aA</b> › <b>Request Desktop Website</b> first.</p></div></li>
        <li><span>3</span><div><p><b>Deploy it.</b> Deploy › New deployment › the gear › Web app. Set Execute as <b>Me</b> and Who has access <b>Anyone</b>, then Deploy. When Google warns the app isn't verified (you made it), tap Advanced › Go to the project › Allow.</p></div></li>
        <li><span>4</span><div><p><b>Paste the Web app URL here.</b></p><input class="in" id="ib-url" inputmode="url" autocomplete="off" autocapitalize="off" spellcheck="false" placeholder="https://script.google.com/macros/s/…/exec"><button class="btn small primary" data-act="ib-connect">Connect</button></div></li>
      </ul>
      ${s.ibShow && inboxScript && ib && ib.key ? `<textarea class="in ta" id="ib-script" rows="6" readonly>${esc(filledScript(inboxScript))}</textarea>` : ''}`;
  }
  return h;
}

/* ---------- sheets ---------- */
function openSheet(s) { S.sheet = s; renderSheet(); $('#sheet-wrap').hidden = false; $('#sheet').scrollTop = 0; }
function closeSheet() { S.sheet = null; $('#sheet-wrap').hidden = true; $('#sheet').innerHTML = ''; }

/* ---------- first-run guide ---------- */
function isStandalone() { try { return (window.matchMedia && matchMedia('(display-mode: standalone)').matches) || navigator.standalone === true; } catch (e) { return false; } }
function isIOS() { return /iPhone|iPad|iPod/.test(navigator.userAgent) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1); }
const SHARE_SVG = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M12 3v12M8 7l4-4 4 4"/><path d="M6 11H5a1 1 0 0 0-1 1v8a1 1 0 0 0 1 1h14a1 1 0 0 0 1-1v-8a1 1 0 0 0-1-1h-1"/></svg>';
const CHECK_SVG = '<svg viewBox="0 0 12 12" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M2.5 6.2l2.3 2.3 4.7-5"/></svg>';
function levelPicker(sel) {
  return `<div class="lv" role="radiogroup" aria-label="How deep to go">${LEVELS.map(l => `<button class="lv-opt${l === sel ? ' on' : ''}" data-act="wl-pick" data-id="${l}" role="radio" aria-checked="${l === sel}">
      <span class="lv-dot" aria-hidden="true"></span><span class="lv-txt"><span class="lv-t">${esc(LEVEL_INFO[l].name)}${l === 'budget' ? '<span class="lv-tag">Good place to start</span>' : ''}</span>
      <span class="lv-d">${esc(LEVEL_INFO[l].desc)}</span><span class="lv-m">${esc(LEVEL_INFO[l].setup)}</span></span></button>`).join('')}</div>
    <p class="muted wl-c">You can go deeper or simpler any time in Settings.</p>`;
}
// How deep to go: the last step before a new ledger, and from Settings to change it.
function renderLevel(el, s) {
  if (!s.pick) s.pick = S.demo ? 'budget' : level();
  el.innerHTML = `<div class="grab"></div><h2>How deep do you want to go?</h2>${levelPicker(s.pick)}
    <div class="sheet-actions"><button class="btn" data-act="close-sheet">${S.demo ? 'Look around' : 'Close'}</button><button class="btn primary" data-act="wl-start">${S.demo ? 'Start my ledger' : 'Save'}</button></div>`;
}
function renderSheet() {
  const s = S.sheet; if (!s) return;
  const el = $('#sheet'); el.classList.remove('qk');
  if (s.kind === 'txn') {
    const t = s.id ? monthTx(s.ym).find(x => x.id === s.id) : null;
    if (t && t.type === 'adj') {
      const a = accById(t.acc), liab = isLiab(a);
      el.innerHTML = `<div class="grab"></div><h2>${esc(t.m || 'Balance correction')}</h2>
        <div class="kv"><span>${liab ? 'Card' : 'Account'}</span><span>${esc(accName(t.acc))}</span></div>
        <div class="kv"><span>Date</span><span>${esc(dayLabel(t.d))}</span></div>
        <div class="kv"><span>${liab ? 'Owed' : 'Balance'} you entered</span><span class="num">${money(shown(a, t.bal))}</span></div>
        ${t.first ? '' : `<div class="kv"><span>Correction</span><span class="num">${esc(adjText(t))}</span></div>`}
        <p class="muted" style="font-size:13px">Entered from your bank app. It isn't spending or income. Delete it and the balance goes back to the figure you entered before.</p>
        <div class="sheet-actions"><button class="btn danger" data-act="del-tx">Delete</button><button class="btn" data-act="close-sheet">Close</button></div>`;
      return;
    }
    let k = t ? kindOf(t) : (s.kind0 || 'exp');
    const defDate = t ? t.d : (S.month === ymOf(todayISO()) ? todayISO() : S.month + '-01');
    let defCat = t && t.cat ? t.cat : S.filterCat || '';
    if (!t && k === 'exp' && isOutside(defCat)) k = 'sp';
    if (!catFits(k, defCat)) defCat = k === 'sp' ? firstSp(defDate) : firstCat(catTypeOf(k));
    const isX = k === 'xfer', isB = k === 'back';
    const defAcc = t ? t.acc : (S.filterAcc || ((k === 'inc' || k === 'back') && (accts().find(a => a.kind === 'debit') || {}).id) || (accts()[0] || {}).id);
    const defTo = t && t.to ? t.to : suggestTo(defAcc);
    el.innerHTML = `<div class="grab"></div><h2>${t ? (isX ? 'Edit transfer' : isB ? 'Edit payback' : 'Edit transaction') : isB ? 'Record a payback' : 'New transaction'}</h2>
      ${accts().length ? '' : '<div class="err">Add a card first in the Cards tab.</div>'}
      <label class="field"><span>Merchant or note</span><input class="in" id="f-m" value="${esc(t ? t.m : '')}" maxlength="60" autocomplete="off" autocorrect="off" enterkeyhint="next"></label>
      ${t && t.raw ? `<p class="raw num" style="margin:-4px 0 12px">Statement: ${esc(t.raw)}</p>` : ''}
      ${t ? '' : `<div id="f-sugg"${isX || isB ? ' hidden' : ''}>${suggHtml(suggFor(''))}</div>`}
      <div class="amt-w"><label class="field"><span>Amount</span><input class="in num amt" id="f-amt" inputmode="decimal" autocomplete="off" value="${t ? Math.abs(t.amt).toFixed(2) : ''}" placeholder="0.00"></label><button type="button" class="num" id="f-sum" data-act="q-key" data-k="=" hidden></button></div>
      <div class="calc" id="f-calc" role="group" aria-label="Calculator">${[['÷', 'Divide'], ['×', 'Multiply'], ['−', 'Subtract'], ['+', 'Add'], ['=', 'Equals']].map(([o, l]) => `<button type="button" data-act="calc" data-op="${o}" aria-label="${l}">${o}</button>`).join('')}</div>
      <div class="row2 fit"><label class="field"><span>Type</span><select class="in" id="f-kind">${kindOptions(k, accts().length > 1)}</select></label>
      <label class="field" id="f-cat-w"${isX || isB ? ' hidden' : ''}><span>Category</span><select class="in" id="f-cat">${catOptionsFor(k, defCat, defDate)}</select></label></div>
      <div class="row2"><label class="field"><span id="f-acc-l">${isX ? 'From' : isB ? 'Into' : 'Card'}</span><select class="in" id="f-acc">${accOptions(defAcc)}</select></label>
      <label class="field"><span>Date</span><input class="in" id="f-date" type="date" value="${esc(defDate)}"></label></div>
      <label class="field" id="f-by-w"${isB ? '' : ' hidden'}><span>Paid back by</span><select class="in" id="f-by">${owerOptions(t && t.by ? t.by : s.by || 'work')}</select></label>
      <div id="f-set-w"${isB ? '' : ' hidden'}><div class="field"><span>What it pays for</span></div><div id="f-set" class="set-list">${isB ? settleList(t && t.by ? t.by : s.by || 'work', t, s.claim) : ''}</div></div>
      <p class="muted" id="f-b-note" style="font-size:13px;margin:6px 0 12px"${isB ? '' : ' hidden'}>Tick what this pays for, or tick nothing to clear the oldest first. Paybacks aren't income.</p>
      <label class="field" id="f-to-w"${isX ? '' : ' hidden'}><span>To</span><select class="in" id="f-to">${accOptions(defTo)}</select></label>
      <p class="muted" id="f-x-note" style="font-size:13px;margin-top:-4px"${isX ? '' : ' hidden'}>A transfer moves money between your own accounts, like paying a card bill or topping up a wallet. It isn't spending.</p>
      <div id="f-ow-w"${(k === 'exp' || k === 'sp') && (atLeast('plan') || (t && t.owed)) ? '' : ' hidden'}>
        <div class="row2"><label class="field"><span>Paid back by</span><select class="in" id="f-ow"><option value="">Nobody, it's mine</option>${owerOptions(t && t.owed ? t.owed.by : '')}</select></label>
        <label class="field" id="f-owa-w"${t && t.owed ? '' : ' hidden'}><span>They owe</span><input class="in num" id="f-owa" inputmode="decimal" placeholder="All of it" value="${t && t.owed ? t.owed.amt.toFixed(2) : ''}"></label></div><button type="button" class="btn small q-half" data-act="q-half">Split in half</button>
        <p class="muted" id="f-ow-note" style="font-size:13px;margin-top:-4px"${t && t.owed ? '' : ' hidden'}></p>
        ${t && owedOf(t) ? (() => { const c = owedState()[t.owed.by].list.find(x => x.t.id === t.id); if (!c) return ''; const back = round2(c.owed - c.left);
          return `<div class="ow-status"><span>${c.left <= 0.004 ? `<b class="t-good">Paid back in full</b>` : `Paid back <b class="num">${money(back)}</b> of <span class="num">${money(c.owed)}</span> so far`}</span>${c.left > 0.004 ? `<button class="btn small" data-act="pay-claim" data-by="${esc(t.owed.by)}" data-id="${esc(t.id)}" data-left="${c.left.toFixed(2)}">Record a payback for this</button>` : ''}</div>`; })() : ''}
      </div>
      ${paidFields(t, defDate)}
      <div class="sheet-actions">${t ? '<button class="btn danger" data-act="del-tx">Delete</button>' : '<button class="btn" data-act="close-sheet">Cancel</button>'}<button class="btn primary" data-act="save-tx">Save</button></div>`;
    if (t && t.owed) updateOwed();
    quickSheet(t);
  } else if (s.kind === 'card') {
    const a = s.id ? accById(s.id) : null;
    el.innerHTML = `<div class="grab"></div><h2>${a ? 'Edit card' : s.first ? 'Add your first card' : 'Add a card'}</h2>
      ${s.first ? '<p class="muted" style="margin-top:-8px">Add each card or account you track. You can add more later.</p>' : ''}
      <label class="field"><span>Name</span><input class="in" id="c-name" value="${esc(a ? a.name : '')}" placeholder="e.g. Rewards Visa" maxlength="40"></label>
      <div class="row2"><label class="field"><span>Last 4 digits</span><input class="in num" id="c-l4" inputmode="numeric" maxlength="4" value="${esc(a ? a.last4 : '')}" placeholder="1234"></label>
      <label class="field"><span>Type</span><select class="in" id="c-kind">${[['credit', 'Credit card'], ['debit', 'Debit card'], ['wallet', 'E-wallet'], ['cash', 'Cash'], ['other', 'Other']].map(([v, l]) => `<option value="${v}"${a && a.kind === v ? ' selected' : ''}>${l}</option>`).join('')}</select></label></div>
      <label class="field"><span>Words on its screen (optional)</span><input class="in" id="c-match" value="${esc(a ? a.match || '' : '')}" placeholder="e.g. a word from the app's header" maxlength="80"></label>
      <p class="muted" style="font-size:13px;margin-top:0">Screenshots are matched to a card by its last 4 digits, its name, or these words. If a card's app shows more than 4 digits, enter the last 4. E-wallets can go without digits.</p>
      <div class="sheet-actions">${a ? '<button class="btn danger" data-act="del-card">Delete</button>' : '<button class="btn" data-act="close-sheet">Cancel</button>'}<button class="btn primary" data-act="save-card">Save</button></div>`;
  } else if (s.kind === 'bal') {
    const a = accById(s.id); if (!a) { closeSheet(); return; }
    const b = balances()[a.id], liab = isLiab(a);
    el.innerHTML = `<div class="grab"></div><h2>${b ? 'Update balance' : 'Add a balance'}</h2>
      <p class="muted" style="margin-top:-8px">${esc(accName(a.id))}</p>
      ${b ? `<div class="kv"><span>Snap Ledger expects</span><span class="num">${money(shown(a, b.v))}</span></div>
      <div class="kv"><span>Last checked</span><span>${esc(checkedOn(b.cp.d))}</span></div>
      <button class="btn wide bal-ok" data-act="bal-ok" data-id="${esc(a.id)}">Confirm, my bank shows the same</button>` : ''}
      <label class="field" style="margin-top:12px"><span>${b ? 'Or enter what your bank app shows' : `${liab ? 'Amount owed' : 'Balance'} in your bank app now`}</span><input class="in num" id="b-val" inputmode="decimal" placeholder="0.00" autocomplete="off"></label>
      <p class="bal-diff" id="b-diff">${balDiffNote(a.id, NaN)}</p>
      <p class="muted" style="font-size:13px">${b ? "If it doesn't match, a correction entry makes up the difference. " : `From now on, everything on this ${liab ? 'card' : 'account'} moves its balance. `}Entries dated before today that you add later are treated as already in this figure.${liab ? ' If the card is in credit, enter a minus amount.' : ''}</p>
      <div class="sheet-actions">${b ? '<button class="btn danger" data-act="bal-stop">Stop tracking</button>' : '<button class="btn" data-act="close-sheet">Cancel</button>'}<button class="btn primary" data-act="bal-save">Save</button></div>`;
  } else if (s.kind === 'level') {
    renderLevel(el, s);
  } else if (s.kind === 'off') {
    offSheet(el);
  } else if (s.kind === 'special') {
    specialSheet(el, s);
  } else if (s.kind === 'taxi') {
    taxiSheet(el);
  } else if (s.kind === 'plan') {
    planSheet(el, s);
  } else if (s.kind === 'spcat') {
    spSheet(el, s);
  } else if (s.kind === 'stat') {
    statSheet(el, s);
  } else if (s.kind === 'settings') {
    if (!inboxOn()) loadInboxScript().catch(() => {});
    const ruleN = Object.keys(st().rules || {}).length;
    const all = txCount();
    const lb = !S.demo && st().lastBackup;
    const catRow = (c, i, arr) => `<div class="cat-item"><input class="in" data-set="catname" data-id="${esc(c.id)}" value="${esc(c.name)}" aria-label="Category name" maxlength="32">
      <button class="mv" data-act="move-cat" data-id="${esc(c.id)}" data-k="-1" aria-label="Move ${esc(c.name)} up"${i === 0 ? ' disabled' : ''}>${ICON.up}</button><button class="mv" data-act="move-cat" data-id="${esc(c.id)}" data-k="1" aria-label="Move ${esc(c.name)} down"${i === arr.length - 1 ? ' disabled' : ''}>${ICON.down}</button>
      <button class="btn small" data-act="del-cat" data-id="${esc(c.id)}">Remove</button></div>`;
    el.innerHTML = `<div class="grab"></div><h2>Settings</h2>
      ${S.demo ? '' : `<div class="sub-h">Your setup</div>
      <div class="kv"><span>${esc(LEVEL_INFO[level()].name)}</span><span><button class="btn ghost small" data-act="setup-level">Change</button></span></div>
      <p class="muted" style="font-size:13px;margin:0">${esc(LEVEL_INFO[level()].desc)}</p>`}
      <div class="sub-h">Your data</div>
      <div class="kv"><span>Stored</span><span>${S.demo ? 'Example data, not saved' : S.mode === 'device' ? 'On this iPhone only' : 'Not being saved'}</span></div>
      <div class="kv"><span>Transactions</span><span class="num">${all}</span></div>
      <div class="kv"><span>Last backup</span><span>${lb ? esc(new Date(lb + 'T00:00:00').toLocaleDateString('en-SG', { day: 'numeric', month: 'short', year: 'numeric' })) : 'Never'}</span></div>
      <p class="muted" style="font-size:13px">Your ledger lives only on this phone. Back it up now and then to Files or iCloud Drive so you can restore it on a new phone.</p>
      <div class="sheet-actions"><button class="btn" data-act="backup">Back up now</button><label class="btn" for="restore-file">Restore backup</label></div>
      <button class="btn wide" data-act="export" style="margin-top:10px">Export all as CSV</button>
      <div class="sub-h">Display</div>
      <label class="field"><span>When you add entries</span><select class="in" data-set="celebrate">${(S.photo ? [['photo', 'Success screen with your photo']] : []).concat([['screen', 'Success screen with the bunny'], ['sweep', 'Bunny sweeps up the screen'], ['hop', 'Bunny hop'], ['off', 'Just a message']]).map(([v, l]) => `<option value="${v}"${celebrateMode() === v ? ' selected' : ''}>${l}</option>`).join('')}</select></label>
      <div class="ph-row">${S.photo ? `<img class="ph-thumb" src="${S.photo}" alt="Your success-screen photo">` : ''}<label class="btn small" for="photo-file">${S.photo ? 'Change photo' : 'Use your own photo'}</label>${S.photo ? '<button class="btn small ghost" data-act="photo-off">Remove</button>' : ''}</div>
      <p class="muted" style="font-size:13px;margin:6px 0 14px">${S.photo ? 'Shown on the success screen. It' : 'Show a photo of your choice on the success screen. It'} stays on this phone and isn't part of backups.</p>
      <label class="field"><span>Currency symbol</span><input class="in" data-set="cur" value="${esc(cur())}" maxlength="4" style="max-width:120px"></label>
      <div class="sub-h">Expense categories</div><p class="muted" style="font-size:13px;margin:-4px 0 8px">Use the arrows to set the order they appear in across the app.</p><div class="cat-list">${cats().filter(c => c.type === 'exp').map(catRow).join('')}</div>
      <div class="sub-h">${SP_NAME} categories</div><div class="cat-list">${spCats().map(catRow).join('')}</div>
      ${atLeast('budget') ? `<p class="muted" style="font-size:13px;margin:6px 0 0">Give a trip its dates in the Budget tab.</p>` : ''}
      <div class="sub-h">Income categories</div><div class="cat-list">${cats().filter(c => c.type === 'inc').map(catRow).join('')}</div>
      <div class="sub-h">Add a category</div>
      <input class="in" id="new-cat" placeholder="New category" maxlength="32" aria-label="New category name">
      <div class="row2" style="grid-template-columns:1fr auto;margin-top:8px"><select class="in" id="new-cat-type" aria-label="Kind"><option value="exp">Expense</option><option value="sp">${SP_NAME}</option><option value="inc">Income</option></select><button class="btn small" data-act="add-cat" style="height:44px">Add</button></div>
      ${inboxSettings(s)}
      <div class="sub-h">Scanning</div>
      <div class="kv"><span>Remembered merchants</span><span>${ruleN} ${ruleN ? '<button class="btn ghost small" data-act="clear-rules">Forget all</button>' : ''}</span></div>
      <button class="btn wide" data-act="wl-open" style="margin-top:4px">Show Snap Ledger to a friend</button>
      <p class="muted" style="font-size:13px">Snap Ledger ${APP_VERSION}. Works offline. Screenshots and statements are read on this phone and never uploaded.</p>
      <div class="sheet-actions" style="margin-top:12px"><button class="btn wide" data-act="close-sheet">Done</button></div>`;
    foldSettings(el);
  } else if (s.kind === 'restore') {
    const when = s.backup.exported ? new Date(s.backup.exported).toLocaleDateString('en-SG', { day: 'numeric', month: 'short', year: 'numeric' }) : 'an unknown date';
    el.innerHTML = `<div class="grab"></div><h2>Restore this backup?</h2>
      <p>Backup from <b>${esc(when)}</b> with <b>${s.count}</b> transaction${s.count === 1 ? '' : 's'} and ${s.backup.settings.accounts.length} card${s.backup.settings.accounts.length === 1 ? '' : 's'}.</p>
      ${!S.demo && txCount() ? `<div class="err">This replaces everything currently in the app (${txCount()} transactions).</div>` : ''}
      <div class="sheet-actions"><button class="btn" data-act="close-sheet">Cancel</button><button class="btn primary" data-act="restore-ok">Restore</button></div>`;
  }
}

// "Already paid" for entries dated after today, as one row under the date. It comes off the balance on the paid
// day, while budgets and Stats count it on its own date. The paid day defaults to when the entry was added.
function paidFields(t, d) {
  const today = todayISO(), on = !!(t && t.paid);
  const pd = on ? t.paid : t && t.t ? isoOf(new Date(t.t)) : today;
  return `<div id="f-paid-w"${d > today ? '' : ' hidden'}>
    <label class="tgl"><input type="checkbox" id="f-paid"${on ? ' checked' : ''}><span>Already paid<i> on</i></span></label>
    <label id="f-paid-d-w"${on ? '' : ' hidden'}><input class="in" type="date" id="f-paid-d" aria-label="Paid on" value="${esc(pd > today ? today : pd)}" max="${today}"></label>
  </div>`;
}
function paidIfAhead(rec) { if (rec.d > todayISO()) rec.paid = todayISO(); return rec; }
function whenTag(t) {
  if (t.d <= todayISO()) return '';
  return t.paid && t.paid < t.d ? ` · <span class="tx-when">Paid ${esc(fmtDate(t.paid))}</span>` : ' · <span class="tx-when up">Upcoming</span>';
}
// Under "Paid back by": shows your share, and hides the amount box when nobody owes anything.
function updateOwed() {
  const by = $('#f-ow').value, n = $('#f-ow-note'), w = $('#f-owa-w'); if (!n) return;
  w.hidden = !by; n.hidden = !by; if (!by) return;
  const amt = calcAmt($('#f-amt').value), oa = parseAmt($('#f-owa').value), o = isFinite(oa) && oa > 0 ? Math.min(oa, amt || oa) : amt;
  n.innerHTML = isFinite(amt) && amt > 0 ? (o >= amt - 0.004 ? `None of it counts as your spending. ${esc(owerName(by))} ${by === 'work' ? 'owes' : 'owe'} you all <span class="num">${money(amt)}</span>.`
    : `Your share, <span class="num">${money(amt - o)}</span>, counts as your spending. ${esc(owerName(by))} ${by === 'work' ? 'owes' : 'owe'} you <span class="num">${money(o)}</span>.`) : 'Leave "They owe" empty if they owe all of it.';
}
// The calculator keys under Amount. The running total shows at the end of the box while there's a sum in it, and
// tapping it is equals: the total takes the sum's place.
function showSum() {
  const a = $('#f-amt'), o = $('#f-sum'); if (!a || !o) return;
  const r = calcSum(a.value), on = r !== null && isFinite(r);
  o.hidden = !on; o.textContent = on ? '= ' + r.toFixed(2) : ''; if (on) o.setAttribute('aria-label', `Equals ${r.toFixed(2)}. Use this total`);
  a.style.paddingRight = on ? o.offsetWidth + 20 + 'px' : '';
}
function setAmt(v, at) {
  const a = $('#f-amt'); a.value = v; a.setSelectionRange(at, at);
  a.dispatchEvent(new Event('input', { bubbles: true }));
}
function calcKey(op) {
  const a = $('#f-amt'); if (!a) return;
  const here = document.activeElement === a && a.selectionStart === a.selectionEnd, v = a.value, at = here ? a.selectionStart : v.length;
  a.focus();
  if (op === '=') {
    const r = calcSum(v); if (r === null) return;
    if (!isFinite(r)) return flagField('f-amt', "That sum doesn't work out. Check the amount.");
    const t = r.toFixed(2); return setAmt(t, t.length);
  }
  // A second operator in a row replaces the first, on either side of the cursor.
  const l = v.slice(0, at).replace(/[+\-−–×xX*÷/\s]+$/, ''), r = v.slice(at).replace(/^[+\-−–×xX*÷/\s]+/, '');
  if (/\d/.test(l)) setAmt(l + op + r, l.length + 1);
}
// Leaving the box turns a finished sum into its total. One still waiting for a number stays as it is.
document.addEventListener('focusout', e => {
  if (e.target.id !== 'f-amt') return;
  const v = e.target.value, r = calcSum(v);
  if (r !== null && isFinite(r) && !/[+\-−–×xX*÷/]\s*$/.test(v)) { e.target.value = r.toFixed(2); showSum(); }
});
// Tapping a calculator key keeps the phone's keypad open.
['pointerdown', 'mousedown'].forEach(ev => document.addEventListener(ev, e => { if (e.target.closest && e.target.closest('#f-calc')) e.preventDefault(); }));
// If the phone's keypad opens over the calculator keys, scroll them into view.
if (window.visualViewport) window.visualViewport.addEventListener('resize', () => {
  const c = $('#f-calc'), a = document.activeElement, vv = window.visualViewport; if (!c || !a || a.id !== 'f-amt') return;
  const over = c.getBoundingClientRect().bottom + 8 - (vv.offsetTop + vv.height);
  if (over > 0) $('#sheet').scrollTop += over;
});
function saveTx() {
  const s = S.sheet;
  const kind = $('#f-kind').value, amt = calcAmt($('#f-amt').value), d = $('#f-date').value, acc = $('#f-acc').value, cat = $('#f-cat').value, m = $('#f-m').value.trim();
  if (!(amt > 0)) return flagField('f-amt', calcSum($('#f-amt').value) !== null && isNaN(amt) ? "That sum doesn't work out. Check the amount." : 'Enter an amount above zero.');
  if (!/^\d{4}-\d{2}-\d{2}$/.test(d)) return toast('Pick a date.');
  if (!accById(acc)) return toast('Add a card first in the Cards tab.');
  if (kind !== 'xfer' && kind !== 'back' && !catFits(kind, cat)) return toast('Pick a category.');
  let rec;
  if (kind === 'xfer') {
    const to = $('#f-to').value;
    if (!accById(to) || to === acc) return toast('Pick two different accounts for a transfer.');
    rec = { d, amt: round2(amt), type: 'xfer', acc, to, cat: '', m: m.slice(0, 60) || 'Transfer' };
    rememberPayFrom(acc, to); saveSettings();
  } else if (kind === 'back') {
    rec = { d, amt: round2(amt), type: 'back', acc, by: $('#f-by').value, cat: '', m: m.slice(0, 60) };
    // Spread the amount over the ticked claims, oldest first. Anything left over clears the oldest others.
    let rem = rec.amt; const alloc = [];
    tickedClaims().forEach(c => { if (rem <= 0) return; const use = round2(Math.min(c.left, rem)); if (use > 0) { alloc.push({ id: c.id, amt: use }); rem = round2(rem - use); } });
    if (alloc.length) rec.alloc = alloc;
  } else {
    rec = { d, amt: round2(kind === 'ref' ? -amt : amt), type: kind === 'inc' ? 'inc' : 'exp', acc, cat, m: m.slice(0, 60) };
    const by = kind === 'exp' || kind === 'sp' ? $('#f-ow').value : '';
    if (by) {
      const oa = parseAmt($('#f-owa').value), o = isFinite(oa) && oa > 0 ? Math.min(round2(oa), rec.amt) : rec.amt;
      rec.owed = { by, amt: o };
    }
  }
  const pd = $('#f-paid') && $('#f-paid').checked ? $('#f-paid-d').value : '';
  if (d > todayISO() && /^\d{4}-\d{2}-\d{2}$/.test(pd)) rec.paid = pd < d ? pd : todayISO();
  const apply = o => { Object.assign(o, rec); if (rec.type !== 'xfer') delete o.to; if (!rec.paid) delete o.paid; if (!rec.owed) delete o.owed; if (rec.type !== 'back') delete o.by; if (!rec.alloc) delete o.alloc; return o; };
  const ym = ymOf(d);
  if (s.id) {
    const old = monthTx(s.ym).find(x => x.id === s.id);
    if (!old) { closeSheet(); return; }
    if (s.ym === ym) { apply(old); saveMonth(ym); }
    else {
      mo()[s.ym].txns = monthTx(s.ym).filter(x => x.id !== s.id); saveMonth(s.ym);
      if (!mo()[ym]) mo()[ym] = { month: ym, txns: [] };
      mo()[ym].txns.push(apply(old)); saveMonth(ym);
    }
    // Remember the merchant's category for next time, but not a trip: it's only for those dates.
    if (old.raw && rec.type !== 'xfer' && rec.type !== 'back' && !hasDates(catById(cat))) { const k = SnapParse.normKey(old.raw); if (k) { const r = st().rules || (st().rules = {}); delete r[k]; r[k] = { c: cat, m: rec.m }; saveSettings(); } }
  } else {
    if (!mo()[ym]) mo()[ym] = { month: ym, txns: [] };
    mo()[ym].txns.push(Object.assign({ id: newId(), raw: '', src: 'manual', t: Date.now() }, rec)); saveMonth(ym);
  }
  closeSheet(); render();
  if (s.id) toast('Saved.');
  else celebrate({ badge: '+1 added', title: rec.type === 'xfer' ? 'Transfer added' : rec.type === 'back' ? 'Payback recorded' : 'Added to your ledger',
    sub: rec.type === 'xfer' ? `${accShort(rec.acc)} → ${accShort(rec.to)} · ${money(rec.amt)}` : rec.type === 'back' ? `${owerName(rec.by)} paid back ${money(rec.amt)} · ${accShort(rec.acc)}` : [rec.m || catName(rec.cat), money(Math.abs(rec.amt)) + (rec.amt < 0 ? ' refund' : ''), accShort(rec.acc)].join(' · ') }, 'Saved.');
}
function saveCard() {
  const name = $('#c-name').value.trim(), l4 = $('#c-l4').value.replace(/\D/g, '').slice(-4), kind = $('#c-kind').value, match = $('#c-match').value.trim().slice(0, 80);
  if (!name) return flagField('c-name', 'Give the card a name.');
  const s = S.sheet;
  if (s.id) Object.assign(accById(s.id), { name, last4: l4, kind, match });
  else st().accounts.push({ id: newId(), name, last4: l4, kind, match });
  saveSettings(); closeSheet();
  if (s.first) S.tab = 'ledger';
  render(); toast(s.id ? 'Card updated.' : 'Card added.');
}

/* ---------- export ---------- */
async function exportCsv() {
  if (S.demo) { toast('Start your ledger first. The example data has nothing to export.'); return; }
  const q = v => { const s = String(v ?? ''); return /[",\n]/.test(s) ? '"' + s.replace(/"/g, '""') + '"' : s; };
  const rows = [['Date', 'Card', 'Category', 'Merchant', 'Amount', 'Type', 'Statement text', 'To card', 'Balance entered', 'Paid back by', 'Owed to you']];
  const typeL = { inc: 'Income', ref: 'Refund', exp: 'Expense', xfer: 'Transfer', adj: 'Balance correction', back: 'Payback' };
  Object.keys(mo()).sort().forEach(ym => monthTx(ym).slice().sort((a, b) => a.d.localeCompare(b.d)).forEach(t => {
    const k = kindOf(t);
    rows.push([t.d, accName(t.acc), t.cat ? catName(t.cat) : '', t.m, t.amt.toFixed(2), typeL[k], t.raw || '', t.to ? accName(t.to) : '', k === 'adj' ? shown(accById(t.acc), t.bal).toFixed(2) : '', t.type === 'back' ? owerName(t.by) : owedOf(t) ? owerName(t.owed.by) : '', owedOf(t) ? owedOf(t).toFixed(2) : '']);
  }));
  await shareFile('snap-ledger-' + todayISO() + '.csv', rows.map(r => r.map(q).join(',')).join('\n'), 'text/csv');
}

/* ---------- toast ---------- */
let toastT, toastFn = null;
// act = { label, fn } adds a button (like Undo) and keeps the message up a little longer.
function toast(msg, act) {
  if (!act) Undo.said = msg;
  const t = $('#toast'); t.textContent = msg; t.hidden = false; toastFn = act ? act.fn : null;
  if (act) { const u = document.createElement('button'); u.className = 'toast-act'; u.dataset.act = 'toast-act'; u.textContent = act.label; t.append(u); }
  // With a form open, the keyboard can cover the bottom of the screen, so show it at the top of what's visible.
  const up = !!S.sheet, vv = window.visualViewport;
  t.classList.toggle('up', up); t.style.top = up ? ((vv ? vv.offsetTop : 0) + 12) + 'px' : '';
  clearTimeout(toastT); toastT = setTimeout(() => { t.hidden = true; toastFn = null; }, act ? 6000 : 3200);
}
// Points at the field a form needs before it can save.
function flagField(id, msg) { const f = $('#' + id); if (f) { f.classList.add('unsure'); f.focus(); } toast(msg); }

/* ---------- celebration ----------
   A bunny hops up, jumps for joy with a burst of confetti, shows how many entries went in, and hops
   away. Pure CSS and SVG, never blocks a tap. Off in Settings, and replaced by a plain message when
   the phone asks for reduced motion. */
const BUNNY_SVG = `<svg class="bunny" viewBox="0 0 120 140" width="104" height="121">
  <g class="bn-ear l"><ellipse class="fur" cx="45" cy="30" rx="10" ry="27"/><ellipse class="in" cx="45" cy="33" rx="4.6" ry="17"/></g>
  <g class="bn-ear r"><ellipse class="fur" cx="75" cy="30" rx="10" ry="27"/><ellipse class="in" cx="75" cy="33" rx="4.6" ry="17"/></g>
  <ellipse class="fur" cx="60" cy="106" rx="33" ry="28"/>
  <ellipse class="belly" cx="60" cy="111" rx="18" ry="15"/>
  <ellipse class="fur" cx="44" cy="131" rx="11" ry="6"/><ellipse class="fur" cx="76" cy="131" rx="11" ry="6"/>
  <circle class="fur" cx="60" cy="68" r="29"/>
  <ellipse class="ck" cx="41" cy="76" rx="6" ry="4"/><ellipse class="ck" cx="79" cy="76" rx="6" ry="4"/>
  <g class="bn-eyes open"><circle cx="50" cy="66" r="4"/><circle cx="70" cy="66" r="4"/><circle class="hl" cx="51.4" cy="64.6" r="1.3"/><circle class="hl" cx="71.4" cy="64.6" r="1.3"/></g>
  <g class="bn-eyes happy"><path d="M45.5 67.5q4.5-5.5 9 0"/><path d="M65.5 67.5q4.5-5.5 9 0"/></g>
  <path class="ns" d="M56.8 73.2h6.4a.8.8 0 0 1 .6 1.3l-3.2 3.1a.9.9 0 0 1-1.2 0l-3.2-3.1a.8.8 0 0 1 .6-1.3z"/>
  <path class="mo" d="M60 77.6v1.6M60 79.2q-2.6 2.6-5 .6M60 79.2q2.6 2.6 5 .6"/>
  <ellipse class="fur pw" cx="49" cy="99" rx="6.5" ry="5"/><ellipse class="fur pw" cx="71" cy="99" rx="6.5" ry="5"/>
</svg>`;
// Confetti pieces for a burst, flying mostly up and outwards, starting after `at` ms.
function confettiBits(at, n) {
  const colors = ['#42668A', '#AFC6DB', '#E1DCCD', '#9BB37E', '#141413'], shapes = ['dot', 'bar', 'star'];
  let bits = '';
  for (let i = 0; i < n; i++) {
    const a = (-172 + i * (164 / (n - 1)) + (Math.random() * 10 - 5)) * Math.PI / 180, d = 58 + Math.random() * 44;
    bits += `<i class="bn-bit ${shapes[i % 3]}" style="--x:${(Math.cos(a) * d).toFixed(1)}px;--y:${(Math.sin(a) * d).toFixed(1)}px;--r:${Math.round(Math.random() * 360 - 180)}deg;--c:${colors[i % colors.length]};animation-delay:${at + Math.round(Math.random() * 70)}ms"></i>`;
  }
  return bits;
}
// How adding entries is celebrated: 'screen' (full success screen), 'sweep' (quick leap up the
// screen), 'hop' (small bunny hop) or 'off'.
const celebrateMode = () => { const s = st() || {}, m = s.celebrate || (s.bunny === false ? 'off' : 'screen'); return m === 'photo' && !S.photo ? 'screen' : m; };
// info: { badge: short hop label, title, sub }. fallback: the plain message used when motion is off.
function celebrate(info, fallback) {
  const reduce = window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches, mode = celebrateMode();
  if (reduce || mode === 'off') { if (fallback) toast(fallback); return; }
  document.querySelectorAll('.bn-fx,.ok-fx,.sw-fx').forEach(e => e.remove());
  clearTimeout(celebT); $('#toast').hidden = true;
  if (mode === 'hop') bunnyHop(info.badge, fallback);
  else if (mode === 'screen' || mode === 'photo') successScreen(info, mode === 'photo' ? S.photo : null);
  else bunnySweep(info.badge, fallback);
}
// The bunny leaps from the bottom of the screen and out the top in under a second, leaving a few
// sparkles where it passed. The pill says what was added.
function bunnySweep(label, fallback) {
  const colors = ['#42668A', '#AFC6DB', '#E1DCCD', '#9BB37E', '#141413'];
  // [height on screen, sideways offset, when the bunny passes (ms)]
  const stars = [[86, -34, 260], [76, 38, 320], [64, -26, 370], [52, 32, 420], [40, -36, 470], [28, 26, 520], [16, -22, 575]]
    .map(([y, x, t], i) => `<i class="sw-star" style="top:${y}%;margin-left:${x}px;animation-delay:${t}ms;--c:${colors[i]}"></i>`).join('');
  const el = document.createElement('div');
  el.className = 'sw-fx'; el.setAttribute('aria-hidden', 'true');
  el.innerHTML = `${stars}<div class="sw-fly"><span class="sw-trail"></span><div class="sw-lean">${BUNNY_SVG}</div></div><div class="sw-pill">${esc(label)}</div>`;
  document.body.appendChild(el);
  $('#toast').textContent = fallback || label; // screen readers still hear it
  celebT = setTimeout(() => el.remove(), 1600);
}
let celebT, okClose = null;
function bunnyHop(label, fallback) {
  const sparks = [[-62, -18, 980], [58, -34, 1080], [-40, -70, 1180]].map(([x, y, t]) => `<i class="bn-spark" style="--x:${x}px;--y:${y}px;animation-delay:${t}ms"></i>`).join('');
  const el = document.createElement('div');
  el.className = 'bn-fx'; el.setAttribute('aria-hidden', 'true');
  el.innerHTML = `<div class="bn-halo"></div><div class="bn-badge">${esc(label)}</div><div class="bn-burst">${confettiBits(620, 16)}${sparks}</div><div class="bn-shadow"></div><div class="bn-move"><div class="bn-squash">${BUNNY_SVG}</div></div>`;
  document.body.appendChild(el);
  $('#toast').textContent = fallback || label; // screen readers still hear it
  celebT = setTimeout(() => el.remove(), 2100);
}
// A full-screen moment: a ring draws itself, the swimming bunny rises through it and pops its head
// out over the top with a splash, its goggles glint, a check lands with ripples, and the summary
// fades up. Closes by itself, or on any tap.
const OK_BUNNY = 'img/bunny.webp';
function splashBits(at) {
  const colors = ['#42668A', '#AFC6DB', '#E1DCCD', '#9BB37E', '#A9A69A'];
  let bits = '';
  for (let i = 0; i < 12; i++) {
    const a = (-165 + i * (150 / 11) + (Math.random() * 10 - 5)) * Math.PI / 180, d = 52 + Math.random() * 40, z = 4 + Math.round(Math.random() * 5);
    bits += `<i class="ok-drop" style="--x:${(Math.cos(a) * d).toFixed(1)}px;--y:${(Math.sin(a) * d).toFixed(1)}px;--c:${colors[i % colors.length]};width:${z}px;height:${z}px;animation-delay:${at + Math.round(Math.random() * 60)}ms"></i>`;
  }
  return bits;
}
// Confetti bursting out all round from the middle of the ring.
function burstBits(at) {
  const colors = ['#42668A', '#AFC6DB', '#E1DCCD', '#9BB37E', '#141413'];
  let bits = '';
  for (let i = 0; i < 18; i++) {
    const a = (i * 20 + Math.random() * 12) * Math.PI / 180, d = 112 + Math.random() * 34, z = 5 + Math.round(Math.random() * 4);
    bits += `<i class="ok-drop${i % 3 ? '' : ' sq'}" style="--x:${(Math.cos(a) * d).toFixed(1)}px;--y:${(Math.sin(a) * d).toFixed(1)}px;--c:${colors[i % colors.length]};width:${z}px;height:${z}px;animation-delay:${at + Math.round(Math.random() * 80)}ms"></i>`;
  }
  return bits;
}
// photo: your own photo pops into the ring in place of the bunny, with confetti all round.
function successScreen(info, photo) {
  const el = document.createElement('div');
  el.className = 'ok-fx'; el.setAttribute('role', 'status');
  const bubbles = [[34, 7, 1050], [70, 5, 1300], [22, 4, 1550], [80, 6, 1750]].map(([x, z, t]) => `<i class="ok-bub" style="left:${x}%;width:${z}px;height:${z}px;animation-delay:${t}ms"></i>`).join('');
  el.innerHTML = `<div class="ok-bg"></div>
    <div class="ok-stage" aria-hidden="true">
      <span class="ok-ring"></span><span class="ok-ring r2"></span>
      <svg class="ok-circle" viewBox="0 0 240 240"><circle class="ok-disc" cx="120" cy="120" r="90"/><circle class="ok-stroke" cx="120" cy="120" r="90"/></svg>
      ${photo ? `<div class="ok-face"><img src="${photo}" alt="" draggable="false"></div><div class="ok-splash ok-conf">${burstBits(900)}</div>`
      : `<div class="ok-splash">${splashBits(840)}</div>
      <div class="ok-peek">
        <div class="ok-bunny"><div class="ok-bob"><img src="${OK_BUNNY}" alt="" draggable="false"><i class="ok-lens l"></i><i class="ok-lens r"></i><i class="ok-gleam"></i></div></div>
        ${bubbles}
      </div>`}
      <svg class="ok-check" viewBox="0 0 54 54"><circle cx="27" cy="27" r="24"/><path d="M16 28l7.5 7.5L39 20"/></svg>
    </div>
    <h2 class="ok-title">${esc(info.title || 'Added')}</h2>
    ${info.sub ? `<p class="ok-sub">${esc(info.sub)}</p>` : ''}
    <p class="ok-hint">Tap anywhere to continue</p>`;
  const close = () => { if (!el.isConnected || el.classList.contains('out')) return; el.classList.add('out'); okClose = null; setTimeout(() => el.remove(), 240); if (S.afterOk) { const f = S.afterOk; S.afterOk = null; f(); } };
  el.addEventListener('click', e => { e.stopPropagation(); close(); });
  document.body.appendChild(el);
  okClose = close;
  celebT = setTimeout(close, 3000);
}

/* ---------- events ---------- */
document.addEventListener('click', e => {
  const b = e.target.closest('[data-act]'); if (!b) return;
  const act = b.dataset.act, id = b.dataset.id;
  switch (act) {
    case 'tab': S.q = ''; S.find = false; document.body.classList.add('enter'); setTimeout(() => document.body.classList.remove('enter'), 900); S.tab = b.dataset.tab; S.budgetEdit = false; S.bgtFrom = null; render(); window.scrollTo(0, 0); break;
    case 'off-open': S.offYm = S.month; openSheet({ kind: 'off' }); break;
    case 'off-month': S.offYm = addMonths(S.offYm || thisYm(), +b.dataset.k); offDraw(`[data-act=off-month][data-k="${b.dataset.k}"]`); break;
    case 'off-day': offSet([b.dataset.d], !isOff(b.dataset.d)); offDraw(`[data-d="${b.dataset.d}"]`); break;
    case 'off-trip': {
      const c = catById(id), l = tripDays(c), ym = S.offYm || thisYm(); offSet(l, !l.every(isOff));
      if (ymOf(c.from) > ym || ymOf(c.to) < ym) S.offYm = ymOf(c.from);
      offDraw(`[data-act=off-trip][data-id="${CSS.escape(id)}"]`); break;
    }
    case 'month': S.month = addMonths(S.month, +b.dataset.k); render(); break;
    case 'this-month': S.month = ymOf(todayISO()); render(); break;
    case 'goto-month': S.month = b.dataset.ym; render(); if (S.sheet && S.sheet.kind === 'stat') renderSheet(); break;
    case 'settings': openSheet({ kind: 'settings' }); break;
    case 'close-sheet': closeSheet(); break;
    case 'wl-pick': S.sheet.pick = id; renderSheet(); break;
    case 'wl-start': {
      const demo = S.demo, pick = (S.sheet && S.sheet.pick) || 'budget';
      closeSheet();
      if (demo) startLedger(pick);
      else if (pick !== level()) { st().level = pick; st().setupHidden = false; saveSettings(); render(); toast(`Switched to ${LEVEL_INFO[pick].name}.`); }
      break;
    }
    case 'wl-open': closeSheet(); wlOpen(); break;
    case 'setup-level': openSheet({ kind: 'level' }); break;
    case 'setup-go': setupGo(id); break;
    case 'setup-hide': st().setupHidden = true; saveSettings(); render(); toast('Hidden. Settings has everything if you need it later.'); break;
    case 'start': openSheet({ kind: 'level' }); break;
    case 'filter-acc': S.filterAcc = id && id !== S.filterAcc ? id : null; render(); break;
    case 'filter-cat': S.filterCat = id && id !== S.filterCat ? id : null; render(); break;
    case 'drill-cat': S.filterCat = id; S.filterAcc = null; S.tab = 'ledger'; render(); window.scrollTo(0, 0); break;
    case 'stat-open': openSheet({ kind: 'stat', id }); break;
    case 'stat-ledger': closeSheet(); S.filterCat = id && id !== 'all' ? id : null; S.filterAcc = null; S.tab = 'ledger'; render(); window.scrollTo(0, 0); break;
    case 'drill-day': {
      if (S.sheet) closeSheet();
      S.filterCat = id === 'all' ? null : id; S.filterAcc = null; S.tab = 'ledger'; render(); window.scrollTo(0, 0);
      const el = document.getElementById('day-' + b.dataset.d);
      if (el) { el.scrollIntoView({ block: 'start' }); window.scrollBy(0, -70); el.classList.add('flash'); setTimeout(() => el.classList.remove('flash'), 1600); }
      break;
    }
    case 'drill-acc': S.filterAcc = id; S.filterCat = null; S.tab = 'ledger'; render(); window.scrollTo(0, 0); break;
    case 'stats-by': { S.statsBy = b.dataset.by; const y = window.scrollY; render(); window.scrollTo(0, y); break; }
    case 'new-tx': { if (S.tab !== 'ledger') { S.filterCat = null; S.filterAcc = null; } openSheet({ kind: 'txn', id: null }); const m = $('#f-m'); if (m) m.focus({ preventScroll: true }); break; }
    case 'new-income': openSheet({ kind: 'txn', id: null, kind0: 'inc' }); break;
    case 'new-payback': openSheet({ kind: 'txn', id: null, kind0: 'back', by: b.dataset.by }); break;
    case 'pay-claim': openSheet({ kind: 'txn', id: null, kind0: 'back', by: b.dataset.by, claim: id, amtAuto: true }); { const a = $('#f-amt'); if (a) a.value = (+b.dataset.left).toFixed(2); } break;
    case 'edit-tx': openSheet({ kind: 'txn', id, ym: b.dataset.ym }); break;
    case 'save-tx': saveTx(); break;
    case 'calc': calcKey(b.dataset.op); break;
    case 'sugg': { const x = S.sheet && S.sheet.sugg && S.sheet.sugg[+b.dataset.k]; if (x) applySugg(x); break; }
    case 'del-tx':
      { const s = S.sheet; mo()[s.ym].txns = monthTx(s.ym).filter(x => x.id !== s.id); saveMonth(s.ym); closeSheet(); render(); }
      break;
    case 'new-card': openSheet({ kind: 'card', id: null }); break;
    case 'edit-card': openSheet({ kind: 'card', id }); break;
    case 'save-card': saveCard(); break;
    case 'del-card': {
      const s = S.sheet; const n = Object.values(mo()).reduce((c, m) => c + ((m && m.txns) || []).filter(t => t.acc === s.id || t.to === s.id).length, 0);
      if (n) { toast(`This card has ${n} transaction${n === 1 ? '' : 's'}. Move or delete them first.`); break; }
      if (b.dataset.armed) { st().accounts = accts().filter(a => a.id !== s.id); saveSettings(); closeSheet(); render(); toast('Card deleted.'); }
      else { b.dataset.armed = '1'; b.textContent = 'Tap again to delete'; }
      break;
    }
    // With a balance already there, leave the keyboard down so confirming it is one tap.
    case 'bal': openSheet({ kind: 'bal', id }); if (!balances()[id]) setTimeout(() => { const i = $('#b-val'); if (i) i.focus(); }, 50); break;
    case 'bal-save': saveBalance(); break;
    case 'bal-ok': confirmBalance(id); break;
    case 'toast-act': { const f = toastFn; toastFn = null; clearTimeout(toastT); $('#toast').hidden = true; if (f) f(); break; }
    case 'bal-stop':
      if (b.dataset.armed) {
        const acc = S.sheet.id;
        Object.keys(mo()).forEach(ym => { const n = monthTx(ym).length; mo()[ym].txns = monthTx(ym).filter(t => !(t.type === 'adj' && t.acc === acc)); if (mo()[ym].txns.length !== n) saveMonth(ym); });
        closeSheet(); render(); toast('Stopped tracking this balance.');
      } else { b.dataset.armed = '1'; b.textContent = 'Tap again to stop'; }
      break;
    case 'toggle-monthly': {
      const c = catById(id); if (!c) break;
      const p = openPlan(), on = !isMonthly(catIn(c, p));
      if (p) p.monthly = p.monthly.filter(x => x !== id).concat(on ? [id] : []);
      else if (on) c.freq = 'monthly'; else delete c.freq;
      saveSettings(); render();
      toast(on ? `${c.name} is now a monthly bill.` : `${c.name} is back to daily.`);
      break;
    }
    case 'photo-off': {
      S.photo = null; savePhoto();
      if (st().celebrate === 'photo') { st().celebrate = 'screen'; saveSettings(); }
      renderSheet(); toast('Photo removed. The bunny is back.'); break;
    }
    case 'nw-toggle': { S.nwOpen = !S.nwOpen; const y = window.scrollY; render(); window.scrollTo(0, y); break; }
    case 'nw-range': { S.nwDays = +b.dataset.n; const y = window.scrollY; render(); window.scrollTo(0, y); break; }
    case 'ow-all': {
      const by = b.dataset.by, was = !!(S.owedAll && S.owedAll[by]);
      S.owedAll = Object.assign({}, S.owedAll, { [by]: !was }); render();
      const nb = document.querySelector(`[data-act="ow-all"][data-by="${by}"]`);
      // Showing fewer: bring the list's top back into view so you don't land below it.
      if (was && nb) { const g = nb.closest('.ow-grp'); if (g && g.getBoundingClientRect().top < 0) { g.scrollIntoView({ block: 'start' }); window.scrollBy(0, -70); } }
      if (nb) nb.focus({ preventScroll: true });
      break;
    }
    case 'plan-open': { S.bgtFrom = b.dataset.from; const y = window.scrollY; render(); window.scrollTo(0, y); break; }
    case 'plan-new': openSheet({ kind: 'plan', from: null }); break;
    case 'plan-edit': openSheet({ kind: 'plan', from: b.dataset.from }); break;
    case 'plan-save': savePlan(); break;
    case 'taxi-open': openSheet({ kind: 'taxi' }); break;
    case 'taxi-go': splitTaxi(); break;
    case 'plan-del':
      if (b.dataset.armed) removePlan(); else { b.dataset.armed = '1'; b.textContent = 'Tap again to remove'; }
      break;
    case 'sp-new': openSheet({ kind: 'spcat' }); break;
    case 'sp-edit': openSheet({ kind: 'spcat', id }); break;
    case 'sc-clear': clearSpDates(); break;
    case 'sc-save': saveSpCat(); break;
    case 'goto-savings': { const el = document.getElementById('savings'); if (el) { el.scrollIntoView({ block: 'start' }); window.scrollBy(0, -70); } break; }
    case 'sp-sheet': openSheet({ kind: 'special', y: b.dataset.y, ym: b.dataset.ym, scope: b.dataset.scope, id: b.dataset.id }); break;
    case 'sp-scope': S.sheet.scope = b.dataset.scope; delete S.sheet.open; renderSheet(); break;
    case 'sp-sort': S.sheet.open = [...document.querySelectorAll('#sheet .sp-day[open]')].map(x => x.dataset.id); S.spSort = b.dataset.by; renderSheet(); break;
    case 'sp-budget': { S.tab = 'budget'; render(); const f = document.getElementById('spb-' + b.dataset.y); if (f) { f.scrollIntoView({ block: 'center' }); f.focus({ preventScroll: true }); } break; }
    case 'budget-edit': S.budgetEdit = true; render(); break;
    case 'budget-cancel': S.budgetEdit = false; render(); break;
    case 'budget-save':
      cats().filter(c => c.type === 'exp').forEach(c => { const el = document.getElementById('b-' + c.id); if (!el) return; const v = parseAmt(el.value); c.budget = v > 0 ? round2(v) : null; });
      saveSettings(); S.budgetEdit = false; render(); toast('Budgets saved.');
      break;
    case 'add-cat': {
      const name = $('#new-cat').value.trim(), type = $('#new-cat-type').value;
      if (!name) break;
      st().categories.push({ id: 'c' + newId(), name: name.slice(0, 32), type, budget: null }); saveSettings(); renderSheet();
      break;
    }
    case 'move-cat': {
      const list = st().categories, c = catById(id); if (!c) break;
      const same = list.filter(x => x.type === c.type), i = same.indexOf(c), j = i + (+b.dataset.k);
      if (j < 0 || j >= same.length) break;
      const a = list.indexOf(c), o = list.indexOf(same[j]);
      list[a] = same[j]; list[o] = c;
      saveSettings();
      const sh = $('#sheet'), y = sh.scrollTop; renderSheet(); sh.scrollTop = y; render();
      const nb = sh.querySelector(`[data-act="move-cat"][data-id="${CSS.escape(id)}"][data-k="${b.dataset.k}"]`);
      if (nb && !nb.disabled) nb.focus();
      break;
    }
    case 'del-cat': {
      const n = Object.values(mo()).reduce((c, m) => c + ((m && m.txns) || []).filter(t => t.cat === id).length, 0);
      if (n) { toast(`${catName(id)} is used by ${n} transaction${n === 1 ? '' : 's'}. Recategorise them first.`); break; }
      const c = catById(id);
      if (cats().filter(x => x.type === c.type).length <= 1) { toast('Keep at least one category of each type.'); break; }
      st().categories = cats().filter(x => x.id !== id);
      [st()].concat(plans()).forEach(p => { if (p.allow && p.allow.cat === id) delete p.allow; });
      plans().forEach(p => { delete p.budgets[id]; p.monthly = p.monthly.filter(x => x !== id); });
      saveSettings();
      if (S.sheet && S.sheet.kind === 'spcat') { closeSheet(); toast(`${c.name} removed.`); } else renderSheet();
      render();
      break;
    }
    case 'clear-rules':
      if (b.dataset.armed) { st().rules = {}; saveSettings(); renderSheet(); toast('Forgot remembered merchants.'); }
      else { b.dataset.armed = '1'; b.textContent = 'Tap again'; }
      break;
    case 'export': exportCsv(); break;
    case 'imp-remove': { const f = S.imp.files.splice(+b.dataset.i, 1)[0]; if (f) try { URL.revokeObjectURL(f.url); } catch (x) {} render(); break; }
    case 'imp-read': readStatements(); break;
    case 'imp-stop': S.imp.stopped = true; if (S.imp.status === 'password') answerPassword(null); break;
    case 'rv-add': addBlankRow(); break;
    case 'rv-src': S.imp.showSource = !S.imp.showSource; { const y = window.scrollY; render(); window.scrollTo(0, y); } break;
    case 'backup': backupNow(); break;
    case 'restore-ok': if (S.sheet && S.sheet.backup) restoreBackup(S.sheet.backup); break;
    case 'pw-ok': answerPassword(($('#pdf-pw') || {}).value || ''); break;
    case 'pw-skip': answerPassword(null); break;
    case 'imp-back': Object.assign(S.imp, { status: 'idle', rows: [], fromInbox: null, source: '' }); render(); break;
    case 'imp-reset': { const ids = S.imp.fromInbox; resetImport(); if (ids) { inboxDone(ids); toast("Discarded. Those emails won't come in again."); } render(); break; }
    case 'ib-copy': copyInboxScript(); break;
    case 'ib-connect': connectInbox(); break;
    case 'ib-review': if (S.sheet) closeSheet(); reviewInbox(); break;
    case 'ib-check': checkInbox(true).then(r => { if (S.sheet && S.sheet.kind === 'settings') renderSheet(); toast(r.ok ? (r.found ? `${r.found} new payment email${r.found === 1 ? '' : 's'}.` : 'No new payment emails.') : inboxProblem() || 'Checking already.'); }); break;
    case 'ib-off':
      if (b.dataset.armed) { S.inbox = null; saveInbox(); renderBanner(); renderSheet(); toast('Disconnected. You can also delete the project on script.google.com.'); }
      else { b.dataset.armed = '1'; b.textContent = 'Tap again to disconnect'; }
      break;
    case 'imp-approve': approveRows(); break;
    case 'rv-all': { const all = S.imp.rows.every(r => r.sel); S.imp.rows.forEach(r => r.sel = !all); $('#rv-list').innerHTML = vGroups(); $('#rv-foot').innerHTML = vFoot(); b.textContent = all ? 'Tick all' : 'Untick all'; break; }
  }
});

// The entry sheet: shows the fields that go with its type, and a category that fits the type.
function syncKind(kind) {
  const x = kind === 'xfer', bk = kind === 'back';
  $('#f-to-w').hidden = !x; $('#f-x-note').hidden = !x; $('#f-cat-w').hidden = x || bk; $('#f-acc-l').textContent = x ? 'From' : bk ? 'Into' : 'Card';
  $('#f-by-w').hidden = !bk; $('#f-b-note').hidden = !bk; $('#f-set-w').hidden = !bk; $('#f-ow-w').hidden = !(kind === 'exp' || kind === 'sp') || !atLeast('plan');
  if (bk) { $('#f-set').innerHTML = settleList($('#f-by').value, null); }
  const sg = $('#f-sugg'); if (sg) sg.hidden = x || bk;
  if (bk) return;
  if (x) { const to = $('#f-to'), from = $('#f-acc'); if (to.value === from.value) { const g = suggestTo(from.value); if (g) to.value = g; } return; }
  const cs = $('#f-cat'), d = $('#f-date').value;
  const fits = catFits(kind, cs.value), keep = fits ? cs.value : kind === 'sp' ? firstSp(d) : firstCat(catTypeOf(kind));
  if (!fits) S.sheet.spAuto = kind === 'sp';
  cs.innerHTML = catOptionsFor(kind, keep, d);
}
function onField(e, isChange) {
  const el = e.target;
  if (!isChange && el.classList && el.classList.contains('unsure') && (el.id === 'c-name' || el.id === 'f-amt' || el.id === 'b-val' || el.id === 'ib-url')) el.classList.remove('unsure');
  if (el.id === 'imp-acc') { S.imp.accountId = el.value; return; }
  if (el.id === 'photo-file') { if (isChange && el.files && el.files[0]) readPhoto(el.files[0]); if (isChange) el.value = ''; return; }
  if (el.id === 'restore-file') { if (isChange && el.files && el.files[0]) readBackup(el.files[0]); if (isChange) el.value = ''; return; }
  if (el.id === 'imp-text') {
    S.imp.text = el.value;
    const b = $('#imp-read-btn');
    if (b) { b.disabled = !readCount(); b.textContent = readLabel(); }
    return;
  }
  if (el.id === 'imp-file' && isChange) { addFiles(el.files); el.value = ''; return; }
  if (el.id === 'f-m' && !isChange && S.sheet && S.sheet.kind === 'txn' && !S.sheet.id) { const w = $('#f-sugg'); if (w) w.innerHTML = suggHtml(suggFor(el.value)); return; }
  if (el.id === 'b-val') { const d = $('#b-diff'); if (d && S.sheet) d.innerHTML = balDiffNote(S.sheet.id, parseAmt(el.value)); return; }
  if (el.id === 'f-date' && S.sheet && S.sheet.kind === 'txn' && $('#f-kind')) {
    if ($('#f-paid-w')) $('#f-paid-w').hidden = !(el.value > todayISO());
    if (!isChange) return;
    const kind = $('#f-kind').value, cs = $('#f-cat'), trip = tripOn(el.value);
    // Special Spending follows the trip its date falls in, until you pick the category yourself.
    if (kind === 'sp' || kind === 'ref') cs.innerHTML = catOptionsFor(kind, kind === 'sp' && S.sheet.spAuto && trip ? trip.id : cs.value, el.value);
    return;
  }
  if (el.id === 'f-kind' && isChange && S.sheet) S.sheet.suggSp = false;
  if (el.id === 'f-cat' && isChange && S.sheet) S.sheet.spAuto = S.sheet.suggSp = false;
  if (el.id === 'f-paid') { $('#f-paid-d-w').hidden = !el.checked; return; }
  if (el.id === 'f-acc' && isChange && $('#f-kind') && $('#f-kind').value === 'xfer') {
    const to = $('#f-to'); if (to && to.value === el.value) { const g = suggestTo(el.value); if (g) to.value = g; }
    return;
  }
  if (el.dataset && el.dataset.claim !== undefined && isChange) { fillFromTicks(); return; }
  if (el.id === 'f-by' && isChange) { $('#f-set').innerHTML = settleList(el.value, null); if (S.sheet.amtAuto) { $('#f-amt').value = ''; } return; }
  if (el.id === 'f-amt') showSum();
  if (el.id === 'f-amt' && !isChange && S.sheet) S.sheet.amtAuto = false;
  if (el.id === 'f-ow' || el.id === 'f-owa' || (el.id === 'f-amt' && $('#f-ow'))) { updateOwed(); if (el.id !== 'f-amt') return; }
  if (el.id === 'f-kind' && isChange) { syncKind(el.value); return; }
  if (el.dataset.set && isChange) {
    if (el.dataset.set === 'budget') {
      const c = catById(el.dataset.id); if (!c) return;
      const v = parseAmt(el.value), n = v > 0 ? round2(v) : null, p = openPlan();
      if (!p) c.budget = n; else if (n) p.budgets[c.id] = n; else delete p.budgets[c.id];
      el.value = n || '';
      saveSettings();
      budgetTotals(p);
      return;
    }
    if (el.dataset.set === 'allow') { saveAllow(); return; }
    if (el.dataset.set === 'spBudget') {
      // Empty means the same as the year before. A typed 0 means no budget that year.
      const v = parseAmt(el.value), all = Object.assign({}, st().spBudgets);
      if (v >= 0) all[el.dataset.y] = round2(v); else delete all[el.dataset.y];
      st().spBudgets = all; saveSettings();
      spBudgetYears().forEach(y => { const f = document.getElementById('spb-' + y); if (f) { f.value = spBudgetOwn(y) === null ? '' : spBudgetOwn(y); f.placeholder = spBudgetHint(y); } });
      return;
    }
    if (el.dataset.set === 'expIncome') {
      const v = parseAmt(el.value), p = openPlan(); (p || st())[p ? 'income' : 'expIncome'] = v > 0 ? round2(v) : null; el.value = v > 0 ? round2(v) : ''; saveSettings();
      const g = $('#s-tgt-v'); if (g) g.textContent = targetText();
      return;
    }
    if (el.dataset.set === 'celebrate') { st().celebrate = el.value; delete st().bunny; saveSettings(); if (el.value !== 'off') celebrate({ badge: 'Hello!', title: 'Hello!', sub: 'This is how adding entries will look.' }); return; }
    if (el.dataset.set === 'cur') { st().cur = el.value.trim().slice(0, 4) || 'S$'; saveSettings(); render(); }
    if (el.dataset.set === 'catname') { const c = catById(el.dataset.id); const v = el.value.trim(); if (c && v) { c.name = v.slice(0, 32); saveSettings(); render(); } }
    return;
  }
  if (el.classList && el.classList.contains('grp-acc') && isChange) {
    const gi = +el.dataset.g, g = S.imp.groups[gi]; if (!g) return;
    g.acc = el.value; g.auto = true; g.inherited = false; g.why = 'your choice';
    S.imp.rows.forEach(r => { if (r.g !== gi) return; r.acc = el.value; if (r.kind === 'xfer') { if (r.dir === 'in') r.to = el.value; else r.from = el.value; } });
    markDuplicates();
    $('#rv-list').innerHTML = vGroups(); const foot = $('#rv-foot'); if (foot) foot.innerHTML = vFoot();
    return;
  }
  if ((el.id === 'bulk-cat' || el.id === 'bulk-acc') && isChange) {
    const v = el.value; if (!v) return;
    let n = 0;
    S.imp.rows.forEach(r => {
      if (!r.sel) return;
      if (el.id === 'bulk-acc') { r.acc = v; n++; }
      else if (r.kind !== 'inc' && r.kind !== 'xfer' && r.kind !== 'back') { if (r.kind !== 'ref') r.kind = isOutside(v) ? 'sp' : 'exp'; r.cat = v; r.conf = 'high'; r.learned = false; r.picked = true; r.spAuto = false; n++; }
    });
    $('#rv-list').innerHTML = vGroups(); el.value = '';
    toast(`Updated ${n} ticked line${n === 1 ? '' : 's'}.`);
    return;
  }
  const row = el.closest('.rv'); if (!row || !el.dataset.f) return;
  const r = S.imp.rows[+row.dataset.i], f = el.dataset.f; if (!r) return;
  if (f === 'sel') { r.sel = el.checked; row.classList.toggle('off', !r.sel); }
  else if (f === 'amt') { r.amt = Math.abs(parseAmt(el.value)); }
  else if (f === 'kind') {
    if (!isChange) return;
    const prev = r.kind; r.kind = el.value;
    if (r.kind === 'back' && !r.by) r.by = 'work';
    if (r.kind === 'xfer' && prev !== 'xfer') {
      // Money out of this card or account (an expense line) goes to another. Money in came from one.
      r.dir = prev === 'exp' || prev === 'sp' ? 'out' : 'in';
      const other = r.dir === 'in' ? suggestFrom(r.acc) : suggestTo(r.acc, r.raw || '', 'payment');
      r.from = r.dir === 'in' ? other : r.acc; r.to = r.dir === 'in' ? r.acc : other;
    }
    r.picked = true;
    if (!catFits(r.kind, r.cat)) r.spAuto = r.kind === 'sp', r.cat = r.kind === 'inc' ? fallbackCat('inc') : r.kind === 'sp' ? firstSp(r.d) : fallbackCat('exp');
    row.outerHTML = vRow(r, +row.dataset.i);
  }
  else if (f === 'cat') { r.cat = el.value; r.conf = 'high'; r.picked = true; r.spAuto = false; el.classList.remove('unsure'); if (isChange && !r.open) row.outerHTML = vRow(r, +row.dataset.i); }
  else if (f === 'd') {
    r.d = el.value;
    // Special Spending follows the trip its date falls in, until you pick the category yourself.
    const trip = isChange && r.kind === 'sp' && r.spAuto && tripOn(r.d);
    if (trip && trip.id !== r.cat) { r.cat = trip.id; row.outerHTML = vRow(r, +row.dataset.i); const foot = $('#rv-foot'); if (foot) foot.innerHTML = vFoot(); return; }
  }
  else if (f === 'from' || f === 'to') { r[f] = el.value; el.classList.toggle('unsure', !el.value); }
  else if (f === 'by') { r.by = el.value; }
  else r[f] = el.value;
  if (r.invalid) { r.invalid = false; const rr = document.querySelector(`.rv[data-i="${row.dataset.i}"]`); if (rr) rr.classList.remove('invalid'); }
  const foot = $('#rv-foot'); if (foot) foot.innerHTML = vFoot();
}
document.addEventListener('input', e => onField(e, false));
document.addEventListener('change', e => onField(e, true));
document.addEventListener('keydown', e => {
  if (e.key === 'Escape' && okClose) { okClose(); return; }
  if (e.key === 'Escape' && S.sheet) closeSheet();
  if (e.key === 'Enter' && e.target && e.target.id === 'pdf-pw') { e.preventDefault(); answerPassword(e.target.value || ''); }
});

['dragover', 'dragenter'].forEach(ev => document.addEventListener(ev, e => { const d = e.target.closest && e.target.closest('#drop'); if (d) { e.preventDefault(); d.classList.add('over'); } }));
['dragleave', 'drop'].forEach(ev => document.addEventListener(ev, e => { const d = e.target.closest && e.target.closest('#drop'); if (d) { e.preventDefault(); d.classList.remove('over'); if (ev === 'drop') addFiles(e.dataTransfer.files); } }));
document.addEventListener('paste', e => {
  if (S.tab !== 'import' || S.imp.status !== 'idle') return;
  const files = Array.from((e.clipboardData && e.clipboardData.files) || []).filter(f => f.type.startsWith('image/'));
  if (files.length) { e.preventDefault(); addFiles(files); }
});

/* ---------- boot ---------- */
/* The level on Stats: how much of today's allowance is left. It settles after each change. Once it's used up, the
   figure says over beside it, and the line below is what was spent, so it can't be read as what's left. */
const lvMake=k=>{
const W=354,H=148,still=matchMedia('(prefers-reduced-motion:reduce)');
let y=0,v=0,amp=0,ph=0,to=0,raf=0;
const draw=()=>{const a=document.getElementById('lvA'+k);if(!a)return false;const t=H-y;let p=`M0 ${H}V${t.toFixed(1)}`;
  for(let x=0;x<=W+8;x+=8)p+=`L${x} ${(t+Math.sin(x/38+ph)*amp+Math.sin(x/21-ph*1.4)*amp*.4).toFixed(1)}`;p+=`V${H}Z`;a.setAttribute('d',p);document.getElementById('lvB'+k).setAttribute('d',p);return true};
const tick=()=>{raf=0;v=(v+(to-y)*.045)*.86;y+=v;amp=Math.min(9,Math.max(amp*.965,Math.abs(v)*1.5));ph+=.13;const end=Math.abs(to-y)<.2&&Math.abs(v)<.05&&amp<.35;if(end){y=to;amp=0}if(draw()&&!end)raf=requestAnimationFrame(tick)};
const go=()=>{if(still.matches){y=to;amp=0;draw()}else if(!raf)raf=requestAnimationFrame(tick)};
const texts=(f,o)=>`<g fill="${f}"><text x="18" y="30" font-family="Newsreader,Georgia,serif" font-size="18" font-weight="500">${o.over?'Today':'Left today'}</text><text x="${W-18}" y="30" text-anchor="end" font-size="14" font-weight="500">${o.day}</text><text x="16" y="${H-46}" font-family="Newsreader,Georgia,serif" font-size="64" font-weight="400" letter-spacing="-1.5"><tspan font-size="26" letter-spacing="-.3" dy="-20">${o.cur}</tspan><tspan dy="20" dx="3">${o.big}</tspan>${o.over?'<tspan font-size="34" letter-spacing="-.3" dx="9">over</tspan>':''}</text><text x="18" y="${H-18}" font-size="15" font-weight="500">${o.of}</text><text x="${W-18}" y="${H-18}" text-anchor="end" font-size="15" font-weight="600">${o.spent}</text></g>`;
document.addEventListener('click',e=>{if(e.target.closest('#liq'+k)){v+=to>24?-5:3;amp=7;go()}});
return o=>{if(o.fresh)y=v=0;to=H*Math.max(0,Math.min(1,o.left));queueMicrotask(()=>{draw();go()});
return `<div class="liq${o.over?' over':''}" id="liq${k}" role="img" aria-label="${o.cur}${o.big} ${o.over?'over':'left'} today, ${o.of}${o.spent?', '+o.spent:''}"><svg viewBox="0 0 ${W} ${H}" font-family="Hanken Grotesk,system-ui,sans-serif" aria-hidden="true"><defs><linearGradient id="lvG${k}" x1="0" y1="${H}" x2="0" y2="0" gradientUnits="userSpaceOnUse"><stop offset="0" style="stop-color:var(--level-2)"/><stop offset="1" style="stop-color:var(--level)"/></linearGradient><clipPath id="lvC${k}"><path id="lvB${k}"/></clipPath></defs>${texts(o.over?'var(--bad)':'var(--on-level)',o)}<path id="lvA${k}" fill="url(#lvG${k})"/><g clip-path="url(#lvC${k})">${texts('var(--on-level)',o)}</g></svg></div>`}};
window.levelHtml=lvMake('');
/* ---------- category icons ----------
   Drawn for the built-in categories. Ones you add get an icon from their name where it's clear, else a tag. */
const CAT_ICONS = {
  food: '<path d="M7 4v6a2 2 0 0 0 4 0V4M9 12v8M16 4c-2 1-2.5 4-2 8h2v8M16 4v8"/>',
  groceries: '<path d="M5 9h14l-1.5 10h-11zM9 9l2-5M15 9l-2-5"/>',
  transport: '<rect x="5" y="4" width="14" height="13" rx="3"/><path d="M5 11h14M8 17v3M16 17v3M8.5 14h.01M15.5 14h.01"/>',
  fun: '<path d="M4 8h16v3a2 2 0 0 0 0 4v3H4v-3a2 2 0 0 0 0-4zM14 8v10"/>',
  shopping: '<path d="M6 8h12l1 12H5zM9 8a3 3 0 0 1 6 0"/>',
  bills: '<path d="M7 3h10v18l-2.5-2-2.5 2-2.5-2L7 21zM10 8h4M10 12h4"/>',
  subs: '<path d="M5 12a7 7 0 0 1 12-5l2 2M19 12a7 7 0 0 1-12 5l-2-2M19 5v4h-4M5 19v-4h4"/>',
  care: '<path d="M12 20s-7-4.500-7-9.500A3.800 3.800 0 0 1 12 8a3.800 3.800 0 0 1 7 2.500C19 15.500 12 20 12 20z"/>',
  special: '<path d="M12 4l2.300 5 5.200.600-3.900 3.600 1.100 5.300L12 15.800 7.300 18.500l1.100-5.300L4.500 9.600 9.700 9z"/>',
  salary: '<path d="M12 4v13M6 11l6 6 6-6M5 20h14"/>',
  xfer: '<path d="M4 9h15l-4-4M20 15H5l4 4"/>',
  adj: '<path d="M5 9h14M5 15h14"/>',
  back: '<path d="M12 4v13M6 11l6 6 6-6M5 20h14"/>',
  tag: '<path d="M4 4h8l8 8-8 8-8-8zM8 8h.01"/>',
  home: '<path d="M4 11l8-7 8 7M6 10v10h12V10M10 20v-6h4v6"/>',
  taxi: '<path d="M4 16v-4l2-5h12l2 5v4zM4 12h16M7 16v3M17 16v3M10 4h4"/>',
  travel: '<path d="M3 13l18-8-6 15-3.500-5.500zM11.500 14.500L21 5"/>',
  health: '<path d="M9 4h6v5h5v6h-5v5H9v-5H4V9h5z"/>',
  edu: '<path d="M12 6c-2-1.500-5-2-8-2v14c3 0 6 .5 8 2 2-1.500 5-2 8-2V4c-3 0-6 .5-8 2zM12 6v14"/>',
  gifts: '<path d="M4 9h16v4H4zM6 13v7h12v-7M12 9v11M12 9C9 9 7 7.500 8 5.500S12 6 12 9c0-3 3-5.500 4-3.500S15 9 12 9"/>',
  fees: '<path d="M6 18L18 6M8 6.500a1.500 1.500 0 1 0 0 3 1.500 1.500 0 0 0 0-3zM16 14.500a1.500 1.500 0 1 0 0 3 1.500 1.500 0 0 0 0-3z"/>'
};
const ICON_WORDS = [[/taxi|cab\b|ride|car\b/i, 'taxi'], [/rent|home|house|mortgage|furnitur/i, 'home'], [/food|meal|lunch|dinner|coffee|eat/i, 'food'], [/grocer|market/i, 'groceries'], [/bus|train|mrt|transport|commut/i, 'transport'], [/health|doctor|medic|dental/i, 'health'], [/gift|donat|giving/i, 'gifts'], [/school|class|course|book/i, 'edu'], [/subscri/i, 'subs'], [/bill|util|phone|insur/i, 'bills'], [/trip|travel|holiday|flight/i, 'travel'], [/shop|cloth/i, 'shopping'], [/gym|beauty|hair/i, 'care'], [/fun|movie|game/i, 'fun']];
function catIcon(id) {
  let k = CAT_ICONS[id] && id;
  if (!k) { const c = catById(id), w = c && ICON_WORDS.find(([re]) => re.test(c.name)); k = !c ? 'tag' : c.type === 'inc' ? 'salary' : isOutside(id) ? 'special' : w ? w[1] : 'tag'; }
  return `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${CAT_ICONS[k]}</svg>`;
}

/* ---------- quicker steps ---------- */
const why = (label, body) => body ? `<details class="why"><summary>${label}${CHEV}</summary>${body}</details>` : '';
// Email and scan review: one line each, opening to the full form. What needs a look is worked out once,
// so lines don't move while you fix them.
const rowUnsure = r => !!r.dup || (r.conf === 'low' && !r.learned && !r.picked) || r.dateGuess || !!r.fx || !!r.invalid || (r.kind === 'xfer' && !(r.from && r.to)) || (accts().length > 1 && !((S.imp.groups || [])[r.g] || {}).auto);
const rowWhy = r => r.invalid ? 'Needs fixing' : r.dup === 'ledger' ? 'Already in ledger?' : r.dup === 'batch' ? 'Appears twice' : r.fx ? `${r.fx} amount` : r.dateGuess ? 'Check date' : r.conf === 'low' && !r.learned && !r.picked ? 'Pick a category' : accts().length > 1 && !((S.imp.groups || [])[r.g] || {}).auto ? 'Check card' : '';
function vLine(r, i) {
  const x = r.kind === 'xfer', b = r.kind === 'back', w = rowWhy(r), acc = x ? `${accShort(r.from)} → ${accShort(r.to)}` : accShort(r.acc);
  const day = r.d === todayISO() ? 'Today' : fmtDate(r.d).replace(/ \d{4}$/, '');
  return `<div class="rv line${r.sel ? '' : ' off'}${r.invalid ? ' invalid' : ''}" data-i="${i}">
    <label class="rv-check"><input type="checkbox" data-f="sel" ${r.sel ? 'checked' : ''} aria-label="Include ${esc(r.m)}"></label>
    <button class="ln-m" data-act="rv-open" data-i="${i}" aria-expanded="false" aria-label="Edit ${esc(r.m)}"><b>${esc(r.m || 'No merchant')}</b><span>${w ? `<em>${esc(w)}</em>` : esc(day) + ' · ' + esc(acc)}</span></button>
    <span class="ln-r"><b class="num">${r.kind === 'inc' || b || r.kind === 'ref' ? '+' : ''}${isFinite(r.amt) ? r.amt.toFixed(2) : '–'}</b>${x || b ? `<span class="ln-k">${x ? 'Transfer' : 'Payback'}</span>` : `<select class="ln-c${r.conf === 'low' && !r.learned && !r.picked ? ' unsure' : ''}" data-f="cat" aria-label="Category for ${esc(r.m)}">${catOptionsFor(r.kind, r.cat, r.d)}</select>`}</span></div>`;
}
function vInboxList() {
  const R = S.imp.rows;
  R.forEach(r => { if (r.look === undefined) r.look = rowUnsure(r); });
  const list = f => R.map((r, i) => f(r) ? vRow(r, i) : '').join(''), a = list(r => r.look), b = list(r => !r.look);
  return (a ? `<div class="ln-h">Check these first</div><div class="lines">${a}</div>` : '') + (b ? `<div class="ln-h">Ready to add</div><div class="lines">${b}</div>` : '');
}
// The entry sheet: the amount has its own keypad, with buttons for the category and card. The fields
// underneath are the same ones as before, so everything saves the same way.
function catUse() { const from = addDays(todayISO(), -60), n = {}; allTx().forEach(t => { if (t.cat && t.d >= from) n[t.cat] = (n[t.cat] || 0) + 1; }); return n; }
function quickSheet(t) {
  const sh = $('#sheet'), box = document.createElement('div'); sh.classList.add('qk');
  const f = id => { const e = $(id); return e && e.closest('.field'); }, amtW = sh.querySelector('.amt-w'), h = sh.querySelector('h2');
  const div = (id, cls) => { const d = document.createElement('div'); d.id = id; if (cls) d.className = cls; return d; };
  const a = $('#f-amt'); a.setAttribute('inputmode', 'none'); a.placeholder = '0.00';
  const m = $('#f-m'); m.placeholder = 'Merchant or note';
  const cats2 = div('q-cat', 'chips q-row'), cards = div('q-acc', 'chips q-row'), pad = div('q-pad'), top = $('#f-kind').closest('.row2'), low = $('#f-acc').closest('.row2'), ow = $('#f-ow-w'), by = f('#f-by');
  pad.innerHTML = ['7', '8', '9', '÷', '4', '5', '6', '×', '1', '2', '3', '−', '.', '0', 'del', '+'].map(k => `<button type="button" class="${'÷×−+'.includes(k) ? 'op' : ''}" data-act="q-key" data-k="${k}" aria-label="${{ del: 'Delete', '÷': 'Divide', '×': 'Multiply', '−': 'Subtract', '+': 'Add' }[k] || k}">${k === 'del' ? '<svg viewBox="0 0 24 24" width="24" height="24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M9 6h11v12H9l-6-6zM13 10l4 4M17 10l-4 4"/></svg>' : k}</button>`).join('');
  const aft = div('q-after'), sugg = $('#f-sugg'), raw = sh.querySelector('.raw'); aft.setAttribute('aria-live', 'polite');
  // A new entry starts on the merchant with the phone's keyboard. Picking a suggestion or tapping Next moves to the amount.
  h.after(...[f('#f-m'), raw, sugg, amtW].filter(Boolean)); amtW.append(aft); amtW.after(cats2); cats2.after(cards);
  // Type and date come first, so changing the type never moves them. Transfers and paybacks get one card with
  // a line for each side of the move instead of the category and card buttons.
  const meta = div('q-meta', 'row2'), mv = div('q-mv'); meta.append(f('#f-kind'), f('#f-date')); h.after(meta, $('#f-paid-w'));
  const sw = document.createElement('button'); sw.type = 'button'; sw.id = 'q-swap'; sw.dataset.act = 'q-swap'; sw.setAttribute('aria-label', 'Swap from and to');
  sw.innerHTML = '<svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M8 4v16M8 20l-4-4M8 20l4-4M16 20V4M16 4l-4 4M16 4l4 4"/></svg>';
  cards.after(mv); mv.append(by, f('#f-acc'), f('#f-to'), sw); low.remove(); top.hidden = true; sh.querySelector('.sheet-actions').before(pad);
  const more = document.createElement('button'); more.type = 'button'; more.id = 'q-more'; more.className = 'lnk'; more.dataset.act = 'q-more'; more.textContent = 'Split it or get paid back'; pad.after(more); more.after(ow);
  S.sheet.owOpen = !!(t && t.owed);
  const use = catUse(); S.sheet.use = use; quickSync();
}
function quickSync() {
  const s = S.sheet, c = $('#q-cat'); if (!s || s.kind !== 'txn' || !c || !$('#f-kind')) return;
  const kind = $('#f-kind').value, x = kind === 'xfer', b = kind === 'back', cs = $('#f-cat');
  const chip = (act, id, on, body) => `<button type="button" class="chip${on ? ' on' : ''}" data-act="${act}" data-id="${esc(id)}" aria-pressed="${on}">${body}</button>`;
  const opts = [...cs.options].map((o, i) => ({ id: o.value, n: o.textContent, i })).sort((p, q) => (s.use[q.id] || 0) - (s.use[p.id] || 0) || p.i - q.i);
  const top = opts.slice(0, 6), cur = opts.find(o => o.id === cs.value); if (cur && !top.includes(cur)) top.unshift(cur);
  const put = (el, h) => { if (el._h !== h) { const y = el.scrollLeft; el.innerHTML = h; el._h = h; el.scrollLeft = y; } };
  c.hidden = x || b; put(c, (s.allCats ? opts : top).map(o => chip('q-cat', o.id, o.id === cs.value, catIcon(o.id) + esc(o.n))).join('') + (!s.allCats && opts.length > top.length ? '<button type="button" class="chip" data-act="q-all">More</button>' : ''));
  c.classList.toggle('all', !!s.allCats);
  // a choice made for you, by a merchant or an entry being edited, scrolls into view
  const pickd = cs.value + '|' + $('#f-acc').value; if (s.pickd !== pickd) { s.pickd = pickd; requestAnimationFrame(() => document.querySelectorAll('.q-row').forEach(row => { const on = row.querySelector('.on'); if (on && !s.allCats) row.scrollTo({ left: on.offsetLeft - row.offsetLeft - 60, behavior: 'smooth' }); })); }
  const ac = $('#q-acc'); ac.hidden = x || b; put(ac, accts().map(a => chip('q-acc', a.id, a.id === $('#f-acc').value, esc(a.name))).join(''));
  $('#q-mv').hidden = !(x || b); $('#q-swap').hidden = !x; $('#f-x-note').hidden = true; if (b) $('#f-b-note').hidden = !document.querySelector('#f-set [data-claim]');
  const mo2 = $('#q-more'), can = (kind === 'exp' || kind === 'sp') && atLeast('plan'); mo2.hidden = !can || s.owOpen; $('#f-ow-w').hidden = !can || !s.owOpen;
  // The sheet sits on the bottom edge, so a shorter type would drop the fields. Taller keys take up the difference.
  $('#q-after').hidden = x || b;
  const sh = $('#sheet'); sh.style.setProperty('--kg', '0px'); const hh = sh.offsetHeight; s.tall = Math.max(s.tall || 0, hh);
  sh.style.setProperty('--kg', Math.min(24, (s.tall - hh) / 4) + 'px');
  const v = calcAmt($('#f-amt').value), sv = $('#sheet [data-act=save-tx]'); sv.textContent = (s.id ? 'Save' : 'Add') + (v > 0 ? ' ' + money(v) : '');
}
document.addEventListener('keydown', e => { if (e.target.id !== 'f-m' || e.key !== 'Enter' || e.isComposing) return; e.preventDefault(); $('#f-amt').focus({ preventScroll: true }); });
// Equals puts the total in the box to carry on from: an operator adds to it, and a digit starts over.
function quickKey(k) {
  const a = $('#f-amt'); let v = a.value;
  if (k === '=') {
    const r = calcSum(v); if (r === null || !isFinite(r)) return;
    v = a.dataset.eq = r % 1 ? r.toFixed(2) : String(r);
  } else if (k === 'del') v = v.slice(0, -1);
  else if ('÷×−+'.includes(k)) { v = v.replace(/[÷×−+]$/, ''); if (!v) return; v += k; }
  else { if (v && v === a.dataset.eq) v = ''; const last = v.split(/[÷×−+]/).pop(); if ((k === '.' && last.includes('.')) || /\.\d\d$/.test(last) || v.length > 20) return; v += k === '.' && !last ? '0.' : k; }
  if (k !== '=') delete a.dataset.eq;
  a.value = v; a.dispatchEvent(new Event('input', { bubbles: true })); a.scrollLeft = 9999;
}
document.addEventListener('mousedown', e => { if (e.target.closest && e.target.closest('#q-pad,#f-sum')) e.preventDefault(); });
['input', 'change', 'click'].forEach(ev => document.addEventListener(ev, () => quickSync()));
document.addEventListener('click', e => {
  const b = e.target.closest('[data-act]'); if (!b) return; const id = b.dataset.id;
  switch (b.dataset.act) {
    case 'q-key': quickKey(b.dataset.k); break;
    case 'q-cat': $('#f-cat').value = id; S.sheet.spAuto = S.sheet.suggSp = false; break;
    case 'q-acc': $('#f-acc').value = id; break;
    case 'q-swap': { const p = $('#f-acc'), q = $('#f-to'), was = p.value; p.value = q.value; q.value = was; break; }
    case 'q-all': S.sheet.allCats = true; break;
    case 'q-more': S.sheet.owOpen = true; { const w = $('#f-ow'); w.value = 'friends'; w.dispatchEvent(new Event('change', { bubbles: true })); } break;
    case 'q-half': { const v = calcAmt($('#f-amt').value); if (v > 0) { $('#f-owa').value = round2(v / 2).toFixed(2); updateOwed(); } break; }
    case 'rv-open': { const r = S.imp.rows[+b.dataset.i]; r.open = !r.open; const el = b.closest('.rv'); el.outerHTML = vRow(r, +b.dataset.i); break; }
    case 'bgt-add': (S.bgtShow = S.bgtShow || {})[id] = 1; render(); { const f = document.getElementById('b-' + id); if (f) f.focus(); } break;
    default: return;
  }
  quickSync();
});
/* ---------- search ----------
   Every word has to match something about an entry: its name, category, card, date or amount.
   >50 and <10 look for bigger and smaller amounts. */
const SEARCH_MAX = 60;
function searchHits(q) {
  const words = q.toLowerCase().replace(/([<>])\s+/g, '$1').split(/\s+/).filter(Boolean);
  if (!words.length) return [];
  return allTx().filter(t => {
    const amt = Math.abs(t.amt), mine = Math.abs(spendAmt(t)), k = kindOf(t);
    const hay = [t.m, t.raw, k === 'xfer' ? 'transfer' : k === 'back' ? 'payback' : k === 'adj' ? 'balance' : k === 'ref' ? 'refund' : '', t.cat ? catName(t.cat) : '', accName(t.acc), t.to ? accName(t.to) : '', t.owed ? 'owed ' + owerName(t.owed.by) : '', new Date(t.d + 'T00:00:00').toLocaleDateString('en-SG', { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' })].join(' ').toLowerCase();
    return words.every(w => {
      const c = /^([<>])(?:s?\$)?(\d+(?:\.\d+)?)$/.exec(w); if (c) return k !== 'adj' && (c[1] === '>' ? amt > +c[2] : amt < +c[2]);
      const n = /^(?:s?\$)?(\d+(?:\.\d{0,2})?)$/.exec(w);
      if (n && (amt.toFixed(2).startsWith(n[1].includes('.') ? n[1] : n[1] + '.') || mine.toFixed(2).startsWith(n[1].includes('.') ? n[1] : n[1] + '.'))) return true;
      return n && !/^\d{4}$/.test(w) ? new RegExp('\\b' + w.replace('.', '\\.') + '\\b').test(hay) : hay.includes(w);
    });
  }).sort((a, b) => b.d.localeCompare(a.d) || (b.t || 0) - (a.t || 0));
}
function vSearch() {
  const q = S.q.trim(), all = searchHits(q), hits = all.filter(inFilter), rows = filterRows(all);
  if (!hits.length) return rows + `<div class="empty"><b>Nothing matches “${esc(q)}”</b>${S.filterAcc || S.filterCat ? 'Try all cards and categories, or another word.' : 'Try part of a name, a category, a month like Dec, or an amount like >50.'}</div>`;
  const spend = round2(hits.reduce((n, t) => n + spendAmt(t), 0)), buys = hits.filter(t => Math.abs(spendAmt(t)) > 0.004).length, months = new Set(hits.map(t => ymOf(t.d))).size;
  const h = `<div class="summary"><div class="fig"><div class="k">Found</div><div class="v">${hits.length}</div></div><div class="fig"><div class="k">Spent</div><div class="v">${money(spend)}</div></div><div class="fig"><div class="k">${months > 1 ? 'A month' : 'Each time'}</div><div class="v">${buys ? money(spend / (months > 1 ? months : buys)) : '—'}</div></div></div>`;
  const groups = []; hits.slice(0, SEARCH_MAX).forEach(t => { const g = groups[groups.length - 1]; if (g && g.d === t.d) g.items.push(t); else groups.push({ d: t.d, items: [t] }); });
  return h + rows + groups.map(g => `<section class="day"><div class="day-h"><span>${esc(fmtDate(g.d))}</span></div>${g.items.map(txRow).join('')}</section>`).join('')
    + (hits.length > SEARCH_MAX ? `<p class="muted" style="text-align:center">Showing the latest ${SEARCH_MAX}. Add a word to narrow it down.</p>` : '');
}
const FIND_SVG = '<svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="11" cy="11" r="6.500"/><path d="M16 16l4 4"/></svg>';
const searchBox = () => `<div class="find">${FIND_SVG}<input id="l-q" type="text" inputmode="search" enterkeyhint="search" autocomplete="off" autocorrect="off" spellcheck="false" placeholder="Search every month" aria-label="Search all entries by name, category, card, date or amount" value="${esc(S.q || '')}"><button data-act="find-close" aria-label="Close search"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M7 7l10 10M17 7L7 17"/></svg></button></div>`;
const ledgerBody = () => (S.q || '').trim() ? vSearch() : vMonth();
document.addEventListener('input', e => { if (e.target.id === 'l-q') { S.q = e.target.value; $('#l-body').innerHTML = ledgerBody(); } });
document.addEventListener('keydown', e => { if (e.target.id !== 'l-q') return; if (e.key === 'Enter') e.target.blur(); else if (e.key === 'Escape') { S.find = false; S.q = ''; render(); } });

/* ---------- wraps ----------
   A week, a month and a year each end with a wrap: a full-screen page or a few, opened from a row on Stats
   that waits until you've seen it. The stamp beside a past month opens that month's again. Every figure comes
   from the app's own sums. settings.wraps keeps the last one seen of each: { week: Monday, month, year }. */
const WR = { el: null };
const wrStill = () => matchMedia('(prefers-reduced-motion:reduce)').matches;
const wrM = (v, d = 0) => money(v, d);
const wrX = '<svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" aria-hidden="true"><path d="M7 7l10 10M17 7L7 17"/></svg>';
const wrEase = p => 1 - Math.pow(1 - p, 3);
const wrMon = iso => addDays(iso, -((weekday(iso) + 6) % 7)), wrWeekOf = mon => Array.from({ length: 7 }, (_, i) => addDays(mon, i)), wrLastWeek = () => wrWeekOf(addDays(wrMon(todayISO()), -7));
const wrDay = iso => fmtDate(iso).replace(/ \d{4}$/, '');
function wrSeal(ym, hit, cls = '') {
  let d = ''; const n = 20, text = monthShort(ym);
  for (let i = 0; i < n; i++) { const a = i / n * 2 * Math.PI, b = (i + 1) / n * 2 * Math.PI, m = (a + b) / 2, P = (r, x) => `${(50 + Math.cos(x) * r).toFixed(1)} ${(50 + Math.sin(x) * r).toFixed(1)}`; d += `${i ? '' : 'M' + P(43, a)}Q${P(52, m)} ${P(43, b)}`; }
  return `<svg class="wr-seal ${hit ? 'hit' : 'miss'} ${cls}" viewBox="0 0 100 100" aria-hidden="true"><path d="${d}Z"/><circle cx="50" cy="50" r="35"/><text x="50" y="${text.length > 3 ? 58 : 59}" text-anchor="middle"${text.length > 3 ? ' class="lo"' : ''}>${esc(text)}</text></svg>`;
}
// The month's savings target, or 0 without budgets to work it out from.
const wrTarget = ym => budgetCats(ym).length ? saveTarget(ym) : 0;
const wrHit = ym => { const t = wrTarget(ym), g = monthFlow(ym).gross; return t ? g >= t - 0.004 : g > 0; };

// Which wraps there's enough in the ledger for. A week needs daily budgets, a month and a year need income.
const wrExp = (from, to) => { for (let m = ymOf(from); m <= ymOf(to); m = addMonths(m, 1)) if (monthTx(m).some(t => t.type === 'exp' && t.d >= from && t.d <= to)) return true; return false; };
const wrHasWeek = wk => atLeast('budget') && wrExp(wk[0], wk[6]) && wk.some(iso => !isOff(iso)) && wk.every(iso => isOff(iso) || (dayLimit(iso) || { daily: 0 }).daily > 0);
const wrHasMonth = ym => atLeast('plan') && ym < thisYm() && !!savingsSince() && ym >= savingsSince() && monthFlow(ym).inc > 0 && monthTx(ym).some(t => t.type === 'exp');
const wrHasYear = y => atLeast('plan') && y < thisYm().slice(0, 4) && Array.from({ length: 12 }, (_, i) => y + '-' + pad(i + 1)).filter(wrHasMonth).length >= 3;
function wrSaw(kind, key) {
  const s = st(), w = s.wraps || {}; if (w[kind] >= key) return;
  s.wraps = Object.assign({}, w, { [kind]: key }); saveSettings();
}
/* The rows on Stats: last week, last month, and in January and February last year, until you've seen them.
   Payments still waiting from that time would change the figures, so the row says so. */
function wrCard() {
  if (S.month !== thisYm()) return '';
  const wk = wrLastWeek(), pm = addMonths(thisYm(), -1), y = String(thisYm().slice(0, 4) - 1), seen = st().wraps || {}, wait = !S.demo && S.inbox && S.inbox.pending || [];
  const row = (kind, key, from, to, ic, t, s) => { if (seen[kind] >= key) return ''; const n = wait.filter(p => p.date >= from && p.date <= to).length;
    return `<button class="wr-row" data-wr="${kind}"><span class="wr-ic">${ic}</span><span class="wr-tx"><b>${t}</b><small>${n ? `${n} payment${n === 1 ? '' : 's'} from then still to check` : s}</small></span>${CHEV}</button>`; };
  const h = (wrHasWeek(wk) ? row('week', wk[0], wk[0], wk[6], '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round"><path d="M5 19v-5M9.700 19V9M14.300 19v-7M19 19V5"/></svg>', 'Your week', `${wrDay(wk[0])} to ${wrDay(wk[6])}, and what's next`) : '')
    + (wrHasMonth(pm) ? row('month', pm, pm + '-01', pm + '-31', wrSeal(pm, wrHit(pm)), `Your ${esc(monthName(pm))}`, 'What you saved, and why') : '')
    + (thisYm().slice(5) <= '02' && wrHasYear(y) ? row('year', y, y + '-01-01', y + '-12-31', '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linejoin="round"><path d="M12 3.500l2.500 5.300 5.800.7-4.300 4 1.100 5.700-5.100-2.800-5.100 2.800L8 13.500l-4.300-4 5.800-.7z"/></svg>', `Your ${y}`, 'A look back at the whole year') : '');
  return h && `<section class="sec wr-card"><div class="sec-h"><h2>Ready to wrap</h2></div>${h}</section>`;
}
// Whether a week stayed within its allowance, and the weeks of a month that have ended. A week over two months goes
// with the one most of it was in, as its wrap does.
const wrWeekHit = wk => wk.filter(iso => !isOff(iso)).reduce((n, iso) => { const x = dayLimit(iso) || { limit: 0, spent: 0 }; return n + x.limit - x.spent; }, 0) > -0.5;
const wrWeeks = ym => { const out = []; for (let m = wrMon(ym + '-04'); ymOf(addDays(m, 3)) === ym && addDays(m, 6) < todayISO(); m = addDays(m, 7)) { const wk = wrWeekOf(m); if (wrHasWeek(wk)) out.push(wk); } return out; };
function wrWeekRow(ym) {
  const l = wrWeeks(ym); if (!l.length) return '';
  return `<div class="wr-wks" role="group" aria-label="Week wraps"><span>Week wraps</span>${l.map(wk => { const ok = wrWeekHit(wk); return `<button data-wr="week" data-d="${wk[0]}" aria-label="${wrDay(wk[0])} to ${wrDay(wk[6])}, ${ok ? 'within' : 'over'} your allowance"><i class="${ok ? 'ok' : 'ov'}"></i>${+wk[0].slice(8)}–${+wk[6].slice(8)}</button>`; }).join('')}</div>`;
}
// The stamp beside a past month's name on Stats, solid when you hit the target. It opens that month's wrap.
const wrStamp = ym => wrHasMonth(ym) ? `<button class="wr-re" data-wr="month" data-ym="${ym}" aria-label="See the wrap for ${esc(monthLabel(ym))}">${wrSeal(ym, wrHit(ym))}</button>` : '';

/* the full-screen page */
function wrOpen(cls, html, label) {
  wrClose(true);
  const el = document.createElement('div'); el.className = 'wr ' + cls; el.setAttribute('role', 'dialog'); el.setAttribute('aria-modal', 'true'); el.setAttribute('aria-label', label); el.tabIndex = -1;
  el.innerHTML = `<button class="wr-x icon-btn" data-wr="close" aria-label="Close">${wrX}</button>${html}`;
  document.body.appendChild(el); document.body.classList.add('wr-on'); WR.el = el; el.focus({ preventScroll: true }); return el;
}
function wrClose(now) {
  const el = WR.el; WR.el = null; if (!el) return; document.body.classList.remove('wr-on'); if (el.classList.contains('wr-welcome')) lsSet('snapledger:welcomed', '1');
  if (now || wrStill()) el.remove(); else { el.classList.add('out'); setTimeout(() => el.remove(), 260); }
  if (!now) render();
}
// Counts a figure from one value to another.
function wrCount(e, v, ms = 1100, from = 0) {
  if (!e) return; if (wrStill()) { e.textContent = wrM(v); return; }
  const t0 = performance.now(), go = t => { if (!e.isConnected) return; const p = Math.min(1, Math.max(0, (t - t0) / ms)); e.textContent = wrM(from + (v - from) * wrEase(p)); if (p < 1) requestAnimationFrame(go); }; e.textContent = wrM(from); requestAnimationFrame(go);
}
/* A wrap is a few pages to tap or swipe through. pages: [tone, html, what to do
   once it shows]. seen: the kind and period to mark once the last page is up. */
function wrStory(id, label, pages, seen) {
  let at = 0; const el = wrOpen('wr-year wr-' + id + (pages.length > 1 ? '' : ' one'), `<div class="wr-segs" aria-hidden="true">${pages.map(() => '<i></i>').join('')}</div><div class="wr-pg" aria-live="polite"></div><div class="wr-nav"><button data-wr="prev" aria-label="Back"></button><button data-wr="next" aria-label="Next"></button></div>`, label);
  const pg = el.querySelector('.wr-pg');
  const go = (n, dir) => { if (n < 0 || n >= pages.length) return; at = n; const end = n === pages.length - 1; el.dataset.tone = pages[n][0]; el.classList.toggle('last', end); el.querySelectorAll('.wr-segs i').forEach((s, i) => s.classList.toggle('on', i <= n));
    const d = document.createElement('div'); d.className = 'wr-in ' + (dir < 0 ? 'back' : 'fwd'); d.innerHTML = pages[n][1]; pg.replaceChildren(d); d.querySelectorAll('[data-n]').forEach(e => wrCount(e, +e.dataset.n, +e.dataset.ms || 1100, +e.dataset.from || 0)); if (pages[n][2]) pages[n][2](d); if (end && seen) wrSaw(id, seen); };
  el._go = k => go(at + k, k); let sx = null, sy = 0;
  el.addEventListener('pointerdown', e => { sx = e.target.matches('input') ? null : e.clientX; sy = e.clientY; }); el.addEventListener('pointerup', e => { if (sx === null) return; const dx = e.clientX - sx; if (Math.abs(dx) > 45 && Math.abs(dx) > Math.abs(e.clientY - sy)) { el._sw = Date.now(); el._go(dx < 0 ? 1 : -1); } sx = null; });
  go(0, 1);
}
const wrWd = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'], wrD3 = iso => wrWd[weekday(iso)].slice(0, 3);
// Spending by category between two dates, your share only, without monthly bills, like the daily allowance.
function wrCats(from, to) { const o = {}; for (let m = ymOf(from); m <= ymOf(to); m = addMonths(m, 1)) monthTx(m).forEach(t => { if (t.type === 'exp' && t.d >= from && t.d <= to && !isOutside(t.cat) && !billOn(t.cat, t.d)) o[t.cat] = (o[t.cat] || 0) + spendAmt(t); }); return o; }
const wrSum = o => Object.values(o).reduce((n, v) => n + v, 0);
/* The parts of a page: a date, one figure with what it means, a chart, then a few lines that each end in a number. */
const wrTop = (k, v, w, s, o = {}) => `<header class="wr-top"><p class="wr-k">${k}</p><p class="wr-fig${o.cls ? ' ' + o.cls : ''}"><span class="num" data-n="${v}" data-ms="${o.ms || 1500}"${o.from !== undefined ? ` data-from="${o.from}"` : ''}>${wrM(v)}</span>${w ? ` <span class="w">${w}</span>` : ''}</p><p class="wr-say">${s}</p></header>`;
const wrHead = (k, h, s = '') => `<header class="wr-top"><p class="wr-k">${k}</p><h2>${h}</h2>${s ? `<p class="wr-say">${s}</p>` : ''}</header>`;
// rows: [name, note, number]
const wrRows = rows => `<dl class="wr-rows">${rows.filter(Boolean).map(([n, s, v], i) => `<div style="--i:${i}"><dt>${n}<small>${s}</small></dt><dd class="num">${v}</dd></div>`).join('')}</dl>`;
// A small coloured line under a number: an arrow up or down, or a dot when neither.
const wrMv = (tone, s, up) => `<small class="wr-mv${tone ? ' t-' + tone : ''}">${tone ? `<svg viewBox="0 0 10 10" aria-hidden="true"><path d="${up === undefined ? 'M5 1a4 4 0 1 0 .01 0Z' : up ? 'M5 1.500L9.500 8.500H.500Z' : 'M5 8.500L.500 1.500H9.500Z'}"/></svg>` : ''}${s}</small>`;
// Special Spending so far at the end of each month, against the year's budget spread evenly over its days.
// Within 3% of the budget either way counts as on pace.
function wrGlide(y) {
  const b = spBudget(y), end = yearDays(y); let c = 0, k = 0;
  return Array.from({ length: 12 }, (_, i) => { const ym = y + '-' + pad(i + 1); c += monthFlow(ym).special; k += daysIn(ym); const g = b * k / end, d = c - g; return { ym, c, g, d, on: b > 0 && Math.abs(d) <= b * .03 }; });
}
const yearDays = y => Array.from({ length: 12 }, (_, i) => daysIn(y + '-' + pad(i + 1))).reduce((n, d) => n + d, 0);
const wrDone = '<div class="wr-two one"><button class="btn primary" data-wr="done">Done</button></div>';
const wrNum = ['no', 'one', 'two', 'three', 'four', 'five', 'six', 'seven'], wrSign = v => (v < 0 ? '−' : '+') + wrM(Math.abs(v)), wrAnd = a => a.length < 2 ? a.join('') : a.slice(0, -1).join(', ') + ' and ' + a[a.length - 1];
/* week, on two pages: over or under, which days, what changed and what's left until Sunday. Then the month so far
   against a usual month and the budget, and what the week did to its projected savings. */
function wrWeek(mon) {
  const wk = mon ? wrWeekOf(mon) : wrLastWeek(), latest = wk[0] === wrLastWeek()[0], today = todayISO(), days = wk.map(iso => { const x = !isOff(iso) && dayLimit(iso) || { off: isOff(iso), limit: 0, spent: 0 }; return { off: x.off, iso, lim: x.limit, base: x.daily || 0, sp: x.spent, d: x.spent - x.limit }; });
  const nOn = days.filter(d => !d.off).length, lim = days.reduce((n, d) => n + d.lim, 0), left = lim - days.reduce((n, d) => n + d.sp, 0), under = left > -0.5, over = days.filter(d => d.d > 0.5), max = Math.max(1, ...days.map(d => Math.max(d.sp, d.lim))), top = days.slice().sort((a, b) => b.d - a.d)[0];
  const buy = () => { const ids = new Set(budgetCats(ymOf(top.iso)).filter(c => !isMonthly(c)).map(c => c.id)); return monthTx(ymOf(top.iso)).filter(t => t.type === 'exp' && t.d === top.iso && ids.has(t.cat)).sort((a, b) => spendAmt(b) - spendAmt(a))[0]; };
  const names = wrAnd(over.map(d => wrWd[weekday(d.iso)])), b = under ? null : buy();
  const say = !over.length ? nOn < 7 ? `${nOn === 1 ? 'Your one budget day' : `All ${wrNum[nOn]} budget days`} stayed within your allowance.` : 'Every day stayed within your allowance.' : under ? `${names} went over, and your other ${nOn < 7 ? 'budget days' : wrNum[7 - over.length] + ' days'} covered it.` : `${wrWd[weekday(top.iso)]} did most of it${b ? `, with ${wrM(spendAmt(b))} at ${esc(b.m)}` : ''}.`;
  // Days next to each other with the same budget share one line and one label, so weekdays and weekends
  // each show their own allowance. Small day-to-day changes from what was spent earlier are averaged out.
  const runs = []; days.forEach((d, i) => { const r = runs[runs.length - 1]; if (r && Math.abs(d.base - r.base) <= r.base * .04) r.n++, r.sum += d.lim; else runs.push({ i, n: 1, base: d.base, sum: d.lim }); });
  // A day keeps its own line where the average would put it on the wrong side.
  const al = i => { const r = runs.filter(r => r.i <= i).pop(), m = r.sum / r.n, d = days[i]; return Math.abs(d.lim - m) < m * .12 && (d.d > 0.5) === (d.sp - m > 0.5) ? m : d.lim; };
  const chart = `<div class="wr-days">${days.map((d, i) => { const o = d.d > 0.5; return `<div style="--i:${i}"><span class="col">${d.off ? '' : `<i class="al" style="bottom:${(al(i) / max * 100).toFixed(1)}%"></i>`}<span class="st${o ? ' ov' : ''}" style="height:${(d.sp / max * 100).toFixed(1)}%">${o ? `<b class="num">+${Math.round(d.d)}</b>` : ''}</span></span><small>${wrWd[weekday(d.iso)].slice(0, 3)}</small></div>`; }).join('')}</div><div class="wr-runs">${runs.map(r => `<span${r.base ? '' : ' class="no"'} style="grid-column:span ${r.n}">${!r.base ? 'Off' : wrM(r.sum / r.n)}${r.base && r.n > 1 ? ' a day' : ''}${runs.length > 1 ? '' : ' allowance'}</span>`).join('')}</div>`;
  // what changed the most from the week before
  const now = wrCats(wk[0], wk[6]), was = wrCats(addDays(wk[0], -7), addDays(wk[0], -1)), tot = wrSum(now) - wrSum(was), mv = wrSum(was) < 1 ? null : [...new Set(Object.keys(now).concat(Object.keys(was)))].map(id => ({ id, d: (now[id] || 0) - (was[id] || 0) })).sort((a, b) => Math.abs(b.d) - Math.abs(a.d))[0];
  // what the week did to the month's projected savings
  const ym = ymOf(wk[3]), at = iso => ymOf(iso) === ym ? projectAtStart(iso) : monthFlow(ym).gross, a = at(wk[0] < ym + '-01' ? ym + '-01' : wk[0]), z = at(addDays(wk[6], 1)), tgt = saveTarget(ym), dz = z - a;
  const N = latest && wrAhead(addDays(wk[6], 1));
  const p1 = wrTop(`${wrDay(wk[0])} to ${wrDay(wk[6])}`, Math.abs(left), under ? 'under' : 'over', say, { cls: under ? 'good' : 'bad', ms: 2100, from: under ? lim : 0 }) + chart + wrRows([
    mv && Math.abs(mv.d) >= 1 && [`${esc(catName(mv.id))} ${mv.d > 0 ? 'rose' : 'fell'} the most`, Math.abs(tot) < 1 ? 'The week cost the same as the one before' : `The week cost ${wrM(Math.abs(tot))} ${tot > 0 ? 'more' : 'less'} than the one before`, wrSign(mv.d)],
    N && ['Your week ahead', `${!N.days.length ? 'Every day is off budget' : `${wrM(N.sum)} for the week${N.off ? `, with ${wrNum[N.off]} day${N.off === 1 ? '' : 's'} off budget` : ''}`}${N.next ? `. ${esc(monthName(ymOf(N.next)))}’s budget starts ${wrWd[weekday(N.next)]}` : ''}`, N.days.map(([v, l]) => `<span class="wr-pr">${wrM(v)}<small class="wr-mv">${l}</small></span>`).join('')]]);
  // The month so far, by the end of that week. A week over two months goes with the one most of it was in.
  const last = ym + '-' + pad(daysIn(ym)), end = wk[6] < last ? wk[6] : last, G = wrSoFar(ym, +end.slice(8, 10)), gone = last < today, word = (d, a, b) => Math.abs(d) < 1 ? null : `<b class="${d > 0 ? 't-bad' : 't-good'}">${wrM(Math.abs(d))} ${d > 0 ? a : b}</b>`;
  const dU = G.usual && G.at - G.usual[G.day], dB = G.at - G.plan[G.day], nth = end.slice(8, 10).replace(/^0/, ''), by = gone && end === last ? '' : ` by the ${nth}${/1\d$/.test(nth) ? 'th' : ['th', 'st', 'nd', 'rd'][nth % 10] || 'th'}`;
  // Monthly budgets already over, by how much, and which.
  const whole = gone && end === last, sp = {}; monthTx(ym).forEach(t => { if (t.type === 'exp' && t.d <= end) sp[t.cat] = (sp[t.cat] || 0) + spendAmt(t); });
  const mb = budgetCats(ym).filter(isMonthly), mo = mb.map(c => ({ n: esc(catName(c.id)), d: (sp[c.id] || 0) - c.budget })).filter(x => x.d >= 1).sort((x, y) => y.d - x.d), since = wk[0] <= ym + '-01' ? 'since ' + wrDay(ym + '-01') : 'from last week';
  const p2 = wrTop(`Daily spending, ${esc(monthName(ym))}${gone && end === last ? '' : ' so far'}`, G.at, 'spent', `${G.usual ? `${word(dU, 'more', 'less') || 'The same'} ${Math.abs(dU) < 1 ? 'as' : 'than'} you usually have${by}, and ` : ''}${word(dB, 'over', 'under') || 'right on'} ${Math.abs(dB) < 1 ? '' : 'your '}budget${by && !G.usual ? by : gone ? '' : ' so far'}.`, { ms: 1500 }) + wrPathChart(G, { aria: `Everyday spending in ${esc(monthName(ym))} so far, against your usual month and your budget`, us: 'Usual', less: 520, min: 160, x: [1, 8, 15, 22, 29].filter(d => d <= G.n).map(d => [d, d]) }) + wrRows([
    mb.length && ['Over on monthly budgets', mo.length ? mo.map(x => `${x.n}&nbsp;${wrM(x.d)}`).join(', ') : 'None so far', `<span class="${mo.length ? 't-bad' : ''}">${wrM(mo.reduce((q, x) => q + x.d, 0))}</span>`],
    atLeast('plan') && incomeOn(ym) > 0 && [whole ? `${esc(monthName(ym))} savings` : 'Projected savings', !tgt ? 'If the rest of the month goes to budget' : Math.abs(z - tgt) < 1 ? 'Right on target' : `${wrM(Math.abs(z - tgt))} ${z > tgt ? 'above' : 'below'} your ${wrM(tgt)} target`, wrM(z) + (Math.abs(dz) < 1 ? wrMv('', `Same as ${since === 'from last week' ? 'last week' : wrDay(ym + '-01')}`) : wrMv(dz > 0 ? 'good' : 'bad', `${dz > 0 ? 'Up' : 'Down'} ${wrM(Math.abs(dz))} ${since}`, dz > 0))]]) + wrDone;
  wrStory('week', 'Your week', [['ink', p1], ['ink', p2]], wk[0]);
}
// Everyday spending added up day by day, for the categories in the daily allowance: this month up to a day,
// the budget's pace, and the average of up to six whole months before. Index 0 is the start of the month.
function wrSoFar(ym, day) {
  const cs = budgetCats(ym).filter(c => !isMonthly(c)), ids = new Set(cs.map(c => c.id)), n = daysIn(ym), run = m => { const o = Array(32).fill(0); monthTx(m).forEach(t => { if (t.type === 'exp' && ids.has(t.cat)) o[+t.d.slice(8, 10)] += spendAmt(t); }); for (let i = 1; i < 32; i++) o[i] += o[i - 1]; return o; };
  const first = allTx().reduce((m, t) => t.type === 'exp' && (!m || t.d < m) ? t.d : m, ''), past = []; for (let m = addMonths(ym, -1); past.length < 6 && first && m >= ymOf(first); m = addMonths(m, -1)) if (m > ymOf(first) || +first.slice(8, 10) <= 5) past.push(run(m));
  const you = run(ym), plan = [0]; for (let d = 1; d <= n; d++) plan.push(plan[d - 1] + cs.reduce((q, c) => q + dayShare(c, ym + '-' + pad(d)), 0));
  // At the last day, a longer past month counts in full, so the average ends on whole months.
  const usual = past.length >= 2 ? Array.from({ length: n + 1 }, (_, d) => past.reduce((q, p) => q + p[d === n ? 31 : d], 0) / past.length) : null;
  return { n, day, at: you[day], you: you.slice(0, day + 1), plan, usual, k: past.length };
}
// The area between line a and line b, up to step n, as one shape per stretch: class hi where a is above, lo where it's below.
function wrGap(a, b, n, pt, hi, lo) {
  let out = '', up = [], back = [], sign = 0; const end = () => { if (sign && up.length > 1) out += `<path class="${sign > 0 ? hi : lo}" d="M${up.concat(back.reverse()).join('L')}Z"/>`; up = []; back = []; sign = 0; };
  for (let d = 0; d <= n; d++) {
    const z = a[d] - b[d], y = d ? a[d - 1] - b[d - 1] : 0;
    if (y * z < 0) { const t = y / (y - z), x = pt(d - 1 + t, b[d - 1] + (b[d] - b[d - 1]) * t); up.push(x); end(); up.push(x); }
    up.push(pt(d, a[d])); back.push(pt(d, b[d])); if (z) sign = Math.sign(z); else if (d) { end(); up.push(pt(d, a[d])); }
  }
  end(); return out;
}
// A path as a line: you so far, against the plan (dotted) and what's usual (grey). For spending the gap is green while
// you're below; with o.good it's green while you're above. Without a usual, ext carries your line on to where it's heading.
// o: aria, to (the dotted line's name), us (the grey line's name), x (labels as [step, text]), less (height the rest needs)
// The height the phone keeps for its status bar and home bar.
function safeH() { const e = document.createElement('div'); e.style.cssText = 'position:fixed;visibility:hidden;padding:env(safe-area-inset-top,0px) 0 env(safe-area-inset-bottom,0px)'; document.body.append(e); const h = e.offsetHeight; e.remove(); return h; }
function wrPathChart(G, o) {
  const W = 346, H = Math.max(o.min || 190, Math.min(360, innerHeight - safeH() - (o.less || 500))), L = 2, R = G.plan[G.n] >= 9999.5 ? 272 : 280, T = 16, B = H - 30, e2 = G.usual ? G.usual[G.n] : G.ext || null, end = [e2, G.plan[G.n]].filter(v => v !== null), top = Math.max(1, ...G.you, ...end), low = Math.min(0, ...G.you, ...G.plan), up1 = o.good ? 'dn' : 'up', dn1 = o.good ? 'up' : 'dn', X = d => L + (R - L) * d / G.n, Y = v => B - (v - low) / (top - low) * (B - T), pt = (d, v) => `${X(d).toFixed(1)} ${Y(v).toFixed(1)}`, path = a => 'M' + a.map((v, d) => pt(d, v)).join('L'), U = G.usual || G.plan;
  const gap = wrGap(G.you, U, G.day, pt, up1, dn1);
  const yp = Y(G.plan[G.n]), yu = e2 === null ? null : Y(e2), near = yu !== null && Math.abs(yp - yu) < 32, m = (yp + yu) / 2, up = yp < yu, lp = near ? Math.max(up ? 12 : 44, m + (up ? -16 : 16)) : Math.max(12, yp), lu = yu === null ? 0 : near ? lp + (up ? 32 : -32) : yu;
  const lab = (y, v, s) => `<text x="${R + 9}" y="${y.toFixed(1)}"><tspan class="v">${wrM(v)}</tspan><tspan x="${R + 9}" dy="14">${s}</tspan></text>`, high = G.at > U[G.day], left = high && X(G.day) > 44, ey = Y(G.at), full = G.day === G.n, under = !left && X(G.day) > R - 44;
  return `<svg class="wr-pace mo" viewBox="0 0 ${W} ${H}" role="img" aria-label="${o.aria}"><path class="ba" d="M${L} ${Y(0).toFixed(1)}H${R}"/><g class="gp">${gap}</g><path class="go" d="${path(G.plan)}"/>${G.usual ? `<path class="us" d="${path(G.usual)}"/>` : e2 === null ? '' : `<path class="us" d="M${pt(G.day, G.at)}L${pt(G.n, e2)}"/>`}<path class="ln" pathLength="1" d="${path(G.you)}"/><circle class="en" cx="${X(G.day)}" cy="${ey}" r="5.500"/>${full && !G.usual && e2 !== null ? '' : `<text class="yo" x="${X(G.day) + (left ? -9 : under ? 0 : 10)}" y="${(left ? ey - 9 : Math.min(B - 4, ey + (under ? 24 : 15))).toFixed(1)}" text-anchor="${left || full ? 'end' : under ? 'middle' : 'start'}">You</text>`}${lab(lp, G.plan[G.n], o.to || 'Budget')}${e2 === null ? '' : lab(lu, e2, o.us)}${o.x.map(([d, s]) => `<text class="x" x="${X(d)}" y="${B + 20}" text-anchor="middle">${s}</text>`).join('')}</svg>`;
}
// Net savings added up month by month, for a year up to ym, on the way to the year's target: planned income less every
// budget, Special Spending's included. Special Spending is lumpy, so like a monthly bill it counts as its whole yearly
// budget until it goes over, or until the year ends with some left. The target's path takes it off as it's used, and what's
// left evenly over the months to come. A year that starts part-way starts its path there. now and was are where the year
// ends if the months left go to budget, as it looked after ym and after the month before (or the target, in the first
// month). every, special and more are ym's part in the change and add up to it.
function wrYearPath(ym) {
  const y = ym.slice(0, 4), M = i => y + '-' + pad(i), since = savingsSince() || ym, has = m => m >= since && monthTx(m).some(t => t.type !== 'adj'), bud = m => budgetCats(m).reduce((n, c) => n + c.budget, 0), sum = f => k => { let q = 0; for (let i = 0; i < k; i++) q += f(M(s + i)); return q; };
  let s = 1; while (s < +ym.slice(5) && !has(M(s))) s++;
  const n = 13 - s, day = +ym.slice(5) - s + 1, sb = spBudget(y), days = sum(daysIn), exp = sum(incomeOn), b = sum(bud), sx = sum(m => monthFlow(m).special), own = sum(m => monthFlow(m).saved), f = monthFlow(ym);
  const kept = k => k === n ? sx(k) : Math.max(sb, sx(k)), used = k => k === n ? sb : k <= day ? Math.min(sb, sx(k)) : used(day) + (sb - used(day)) * (days(k) - days(day)) / (days(n) - days(day));
  const you = Array.from({ length: day + 1 }, (_, i) => own(i)), plan = Array.from({ length: n + 1 }, (_, i) => exp(i) - b(i) - used(i)), end = k => own(k) + sx(k) + (exp(n) - exp(k)) - (b(n) - b(k)) - kept(k);
  return { y, n, s, day, at: you[day], you, plan, usual: null, ext: end(day), now: end(day), was: end(day - 1), sb, sx: sx(day), sp: f.sp - f.special, b: bud(ym), inc: f.inc, exp: incomeOn(ym), every: bud(ym) - f.sp + f.special, special: kept(day - 1) - kept(day), more: f.inc - incomeOn(ym),
    ok: plan[n] > 0 && Array.from({ length: n }, (_, i) => incomeOn(M(s + i)) > 0 && bud(M(s + i)) > 0).every(Boolean) };
}
// What the week from Monday can take, as it stood that morning, so it's the same whenever the wrap is opened: a day on
// average, or a weekday and a weekend day. If a new month starts in it (next), its days go by the new budget.
function wrAhead(mon) {
  const k = (dayLimit(mon, true) || { k: 1 }).k, ds = Array.from({ length: 7 }, (_, i) => addDays(mon, i)), can = iso => budgetCats(ymOf(iso)).filter(c => !isMonthly(c)).reduce((n, c) => n + dayShare(c, iso), 0) * (ymOf(iso) === ymOf(mon) ? k : 1);
  const sum = l => l.reduce((n, iso) => n + can(iso), 0), a = allowOn(mon) || allowOn(ds[6]), off = iso => { const w = allowOn(iso) || a, d = weekday(iso); return d === 0 || d === 6 || (d === 5 && w.from !== 6); }, on = ds.filter(iso => !isOff(iso)), we = a ? on.filter(off) : [], wd = on.filter(iso => !we.includes(iso));
  return { sum: sum(ds), next: ds.find(iso => ymOf(iso) !== ymOf(mon)), off: 7 - on.length, days: a ? [wd.length && [sum(wd) / wd.length, 'a weekday'], we.length && [sum(we) / we.length, 'a weekend day']].filter(Boolean) : on.length ? [[sum(ds) / on.length, 'a day']] : [] };
}

/* month, on two pages: what you saved, which categories did it and what stood out. Then the year's savings on the way
   to December: where the year is heading, and what moved that since the month before. */
function wrMonth(ym = addMonths(thisYm(), -1)) {
  const nx = addMonths(ym, 1), f = monthFlow(ym), tgt = wrTarget(ym), hit = wrHit(ym), d = f.gross - tgt, P = monthPlan(ym), since = savingsSince(), bd = P.spentB - P.totalB, xi = incomeOn(ym) > 0 ? f.inc - incomeOn(ym) : 0;
  const why = []; if (P.totalB && Math.abs(bd) >= 1) why.push(`spent ${wrM(Math.abs(bd))} ${bd > 0 ? 'over' : 'under'} budget`); const unb = P.unb.reduce((q, id) => q + P.sp[id], 0); if (P.totalB && unb >= 1) why.push(`${why.length ? '' : 'spent '}${wrM(unb)} outside your budgets`); if (Math.abs(xi) >= 1) why.push(`earned ${wrM(Math.abs(xi))} ${xi > 0 ? 'more' : 'less'} than planned`);
  const over = (id, m) => { const c = budgetCats(m).find(x => x.id === id); return !!c && (spendByCat(m)[id] || 0) > c.budget + 0.5; }, run = id => { let n = 0; for (let m = ym; m >= since && over(id, m); m = addMonths(m, -1)) n++; return n; };
  // The three categories furthest from budget, then the rest together.
  const all = P.withB.map(c => ({ id: c.id, n: catName(c.id), d: (P.sp[c.id] || 0) - c.budget, b: c.budget })).sort((a, b) => Math.abs(b.d) - Math.abs(a.d)), rest = all.slice(3), bl = all.slice(0, 3).concat(rest.length ? { n: rest.length > 1 ? `${rest.length} others` : rest[0].n, d: rest.reduce((n, x) => n + x.d, 0) } : []), md = Math.max(1, ...bl.map(x => Math.abs(x.d)));
  const bars = P.totalB ? `<div class="wr-div">${bl.map((x, i) => `<div style="--i:${i}"><span>${esc(x.n)}</span><span class="ax"><i class="${x.d > 0.5 ? 'ov' : ''}" style="--w:${(Math.abs(x.d) / md * 50).toFixed(1)}%"></i></span><b class="num ${x.d > 0.5 ? 't-bad' : 't-good'}">${wrSign(x.d)}</b></div>`).join('')}<p><span>Under budget</span><span>Over</span></p></div>` : '';
  // For each category in red, the biggest purchase behind it, and how many there were when that's what went up.
  const mix = insMix(ym), x1 = v => Math.round(v), ride = n => /taxi|cab|ride|bus|mrt|train|transport/i.test(n), why1 = all.slice(0, 3).filter(x => x.d > 0.5).map(x => {
    const l = monthTx(ym).filter(t => t.type === 'exp' && t.cat === x.id && spendAmt(t) > 0).sort((a, b) => spendAmt(b) - spendAmt(a)), t = l[0], m = mix.find(q => q.id === x.id) || {}, w = ride(x.n) ? 'rides' : isMonthly(budgetCats(ym).find(c => c.id === x.id)) ? 'payments' : 'purchases'; if (!t) return null;
    return [esc(x.n), `${esc(t.m)}, ${wrDay(t.d)}${l.length < 2 ? '' : `. One of ${l.length}${m.up === 'often' ? ` ${w}, usually ${x1(m.was.n)}` : m.up ? ` ${w}, averaging ${wrM(m.now.a)}, usually ${wrM(m.was.a)}` : ''}`}`, wrM(spendAmt(t))];
  }).filter(Boolean);
  const sl = nx === thisYm() ? insSlack(ym, addMonths(nx, 1)) : null;
  // In a month with nothing in red, a category that rose: how often or how pricey, against what's usual.
  const up = why1.length ? null : mix.filter(x => x.up).map(x => x.up === 'often' ? [`${esc(x.n)}, more often`, `About ${wrM(x.now.a)} ${ride(x.n) ? 'a ride' : 'each'}, usually ${wrM(x.was.a)}`, `${x1(x.now.n)}×${wrMv('bad', `Up from ${x1(x.was.n)}`, true)}`]
    : [`${esc(x.n)}, pricier`, `${x1(x.now.n)} ${ride(x.n) ? 'rides' : 'purchases'}, usually ${x1(x.was.n)}`, `${wrM(x.now.a)}${wrMv('bad', `Up from ${wrM(x.was.a)}`, true)}`])[0];
  const sub = (f.gross < 0 ? 'Short' : 'Saved') + (!tgt ? '' : Math.abs(d) < 0.5 ? ', right on target' : `, ${wrM(Math.abs(d))} ${d > 0 ? 'above' : 'below'} target`);
  const dec = ym.slice(5) === '12';
  const mode = celebrateMode(), pic = mode === 'photo' && S.photo, seal = `<div class="wr-stage" aria-hidden="true"><span class="wr-ripple"></span>${mode === 'off' ? '' : `<span class="wr-peek"><img class="wr-pic${pic ? ' ph' : ''}" src="${pic || OK_BUNNY}" alt="" draggable="false"></span>`}${wrSeal(ym, hit, 'big')}${mode === 'off' ? '' : `<div class="wr-burst">${confettiBits(430, 16)}</div>`}</div>`;
  // Where the year is heading, how much that changed from the month before, and the three parts that add up to it.
  const G = wrYearPath(ym), dz = G.now - G.was, gap = G.now - G.plan[G.n], first1 = G.day === 1, pm = esc(monthName(addMonths(ym, -1))), tone = v => v > 0.5 ? 't-good' : v < -0.5 ? 't-bad' : '';
  const say = (v, up, down) => `<b class="${tone(v)}">${wrM(Math.abs(v))} ${v > 0 ? up : down}</b>`, toT = Math.abs(gap) < 1 ? 'Right on target' : say(gap, 'above', 'below') + ' target';
  const sayY = `${toT}.${dec ? '' : ` ${G.at < 0 ? `${wrM(-G.at)} short` : `${wrM(G.at)} saved`} so far.`}`;
  const part = (v, good, bad, even) => `<span class="${tone(v)}">${Math.abs(v) < 0.5 ? wrM(0) : wrSign(v)}</span><small class="wr-mv">${Math.abs(v) < 0.5 ? even : v > 0 ? good : bad}</small>`;
  const p2 = G.ok && wrTop(dec ? `Saved in ${G.y}` : `${G.y} savings, projected`, Math.abs(G.now), G.now < 0 ? 'short' : '', sayY, { ms: 1500 }) + wrPathChart(G, { good: true, to: 'Target', us: dec ? 'Saved' : 'Projected', aria: `Savings in ${G.y} up to ${esc(monthName(ym))}, on the way to a target of ${wrM(G.plan[G.n])}`, less: 590, min: 160, x: Array.from({ length: G.n }, (_, i) => [i + 1, 'JFMAMJJASOND'[G.s + i - 1]]) })
    + `<p class="wr-why"><span>Change from ${first1 ? 'target' : pm}</span><b class="num ${tone(dz)}">${Math.abs(dz) < 0.5 ? wrM(0) : wrSign(dz)}</b></p>` + wrRows([
    ['Everyday spending', `${wrM(G.sp)} on a ${wrM(G.b)} budget${unb > 0.5 ? `, ${wrM(unb)} of it unbudgeted` : ''}`, part(G.every, 'under budget', 'over budget', 'on budget')],
    (G.sx > 0.5 || G.sb > 0) && [esc(SP_NAME), G.sb ? `${wrM(G.sx)} of ${wrM(G.sb)} spent this year` : `${wrM(G.sx)} this year, with no budget`, part(G.special, 'left unspent', G.sb ? 'over budget' : 'not planned', G.sx > G.sb + 0.5 ? 'no change' : 'within budget')],
    ['Income', `${wrM(G.inc)} of ${wrM(G.exp)} planned`, part(G.more, 'more than planned', 'less than planned', 'as planned')]]) + wrDone;
  wrStory('month', 'Your ' + monthName(ym), [['ink', seal + wrTop(esc(monthName(ym)), Math.abs(f.gross), '', `${sub ? `<b class="${d >= -0.5 ? 't-good' : 't-bad'}">${sub}</b> ` : ''}${why.length ? `You ${wrAnd(why)}.` : ''}`, { ms: 1700 }) + bars + (why1.length ? `<p class="wr-h">Biggest purchase where you went over</p>` : '') + wrRows([
    ...why1, up,
    why1.length < 2 && sl && [`Unused budget`, `${esc(sl.n)} peaked at ${wrM(sl.hi)} in ${sl.k} months, on a ${wrM(sl.b)} budget. <button class="wr-lk" data-wr="trim" data-id="${esc(sl.id)}" data-to="${sl.to}">Lower it</button>`, `${wrM(sl.left * 12)}<small class="wr-mv">a year</small>`]
  ]) + (p2 ? '' : wrDone)], p2 && ['ink', p2]].filter(Boolean), ym);
}

/* ---------- insights ----------
   Each one is worked out from past months only, needs at least three of them, and stays out of sight when
   it has nothing useful to say. */
// Whole months with spending and income recorded, up to and including ym, oldest first, at most n of them.
function insMonths(ym, n) {
  const since = savingsSince(), out = []; if (!since) return out;
  for (let m = ym; m >= since && out.length < n; m = addMonths(m, -1)) if (m < thisYm() && monthTx(m).some(t => t.type === 'exp') && monthFlow(m).inc > 0) out.unshift(m);
  return out;
}
// Budget you never use: the category with the most left over even in its highest month. The amount to set is
// that month's spending, rounded up to the next 10.
function insSlack(ym, nx) {
  const ms = insMonths(ym, 6); if (ms.length < 3) return null;
  // A budget with weekday and weekend amounts changes with the calendar, so it's averaged over the year ahead.
  const avg = id => Array.from({ length: 12 }, (_, i) => (budgetFull(addMonths(nx, i)).find(c => c.id === id) || {}).budget || 0).reduce((n, v) => n + v, 0) / 12;
  return budgetFull(nx).map(c => { const hi = Math.max(...ms.map(m => spendByCat(m)[c.id] || 0)), to = Math.ceil(hi / 10) * 10; return { id: c.id, n: catName(c.id), hi, to, b: avg(c.id), k: ms.length, left: avg(c.id) - to }; })
    .filter(x => x.hi > 0.5 && x.left >= 20 && x.left >= x.b * .1).sort((a, b) => b.left - a.left)[0] || null;
}
// What stood out: budgets you went over, the ones that cost the most over their run of months first, and whether it was
// more often or pricier than the three months before. In a month with none, what rose the most. It takes four buys to say
// how often or how pricey, and Other is a mix of things, where neither says much.
function insMix(ym) {
  const since = savingsSince(), pv = insMonths(addMonths(ym, -1), 3), of = (id, l) => { const x = l.flatMap(m => monthTx(m).filter(t => t.type === 'exp' && t.cat === id && spendAmt(t) > 0)), sum = x.reduce((n, t) => n + spendAmt(t), 0); return { n: x.length / l.length, a: x.length ? sum / x.length : 0, s: sum / l.length }; };
  const all = budgetCats(ym).filter(c => c.id !== 'other').map(c => {
    const now = of(c.id, [ym]), was = pv.length > 1 ? of(c.id, pv) : null, often = was ? (now.n - was.n) * (now.a + was.a) / 2 : 0, dear = was ? (now.a - was.a) * (now.n + was.n) / 2 : 0, top = Math.max(often, dear), d = m => { const x = budgetCats(m).find(z => z.id === c.id); return x ? (spendByCat(m)[c.id] || 0) - x.budget : 0; };
    let run = 0, sum = 0; for (let m = ym; m >= since && d(m) > 0.5; m = addMonths(m, -1)) { run++; sum += d(m); }
    return { id: c.id, n: catName(c.id), b: c.budget, mo: isMonthly(c), now, was, top, d: d(ym), run, sum, up: was && was.n >= 4 && now.s >= was.s && top >= 20 && top >= was.s * .1 ? (often > dear ? 'often' : 'dear') : '' };
  }).filter(x => x.now.n >= 4), over = x => x.d >= 20 && x.d >= x.b * .1;
  return all.filter(x => over(x) || x.up).sort((a, b) => over(b) - over(a) || (over(a) ? b.sum - a.sum : b.top - a.top));
}
// Weekday and weekend amounts scaled down together, to the nearest 50 cents.
const wrTrimAllow = (a, to, was) => ({ wd: Math.round(a.wd * to / was * 2) / 2, we: Math.round(a.we * to / was * 2) / 2 });
// Lowering a budget from the month wrap: the app's own budget sheet, starting next month, with that category filled in.
// Nothing changes until it's saved there.
function wrTrim(id, to) {
  wrClose(true); const nx = addMonths(thisYm(), 1), p = planOn(nx), was = insSlack(addMonths(thisYm(), -1), nx), a = allowIn(p), two = v => wrM(v, v % 1 ? 2 : 0), z = a && a.cat === id && was && was.id === id ? wrTrimAllow(a, to, was.b) : null;
  const say = z ? `${two(a.wd)} to <b>${two(z.wd)}</b> on weekdays and ${two(a.we)} to <b>${two(z.we)}</b> on weekends, about ${wrM(to)} a month` : `${wrM(budgetFull(nx).find(c => c.id === id).budget)} to <b>${wrM(to)}</b> a month`;
  S.tab = 'budget'; S.bgtFrom = p ? p.from : null; render(); window.scrollTo(0, 0);
  openSheet({ kind: 'plan', from: planAt(nx) ? nx : null, start: nx, trim: { id, to, z, say: `${esc(catName(id))} goes from ${say}. Everything else stays the same.` } });
}

/* year: four pages and a poster */
function wrYearData(y) {
  const since = savingsSince(), ms = Array.from({ length: 12 }, (_, i) => y + '-' + pad(i + 1)).map(ym => Object.assign(monthFlow(ym), { has: ym >= since && monthTx(ym).some(t => t.type !== 'adj') })), on = ms.filter(m => m.has), sum = k => on.reduce((n, m) => n + m[k], 0), cat = {}, bud = {};
  on.forEach(m => { const sp = spendByCat(m.ym), bs = budgetCats(m.ym); Object.keys(sp).forEach(id => { if (!isOutside(id)) cat[id] = (cat[id] || 0) + sp[id]; });
    bs.forEach(c => { const o = bud[c.id] = bud[c.id] || { id: c.id, n: catName(c.id), d: 0, ov: 0, k: 0 }, x = (sp[c.id] || 0) - c.budget; o.d += x; o.k++; if (x > 0.5) o.ov++; }); });
  const inc = sum('inc'), saved = sum('saved'), gross = sum('gross'), special = sum('special'), target = on.every(m => wrTarget(m.ym) > 0) ? on.reduce((n, m) => n + wrTarget(m.ym), 0) : 0, more = target ? on.reduce((n, m) => n + m.inc - incomeOn(m.ym), 0) : 0;
  return { y, ms, on, inc, saved, gross, special, target, more, day: target > spBudget(y) ? gross - target - more : -(inc - gross), keep: inc > 0 ? Math.round(saved / inc * 100) : 0, hits: on.filter(m => wrHit(m.ym)).length, best: on.slice().sort((a, b) => b.saved - a.saved)[0],
    cats: Object.keys(cat).map(id => ({ id, n: catName(id), v: cat[id] })).sort((a, b) => b.v - a.v), bud: Object.values(bud).sort((a, b) => b.d - a.d), sp2: spYear(y).groups.filter(g => g.sum > 0.5) };
}
// A waterfall: totals stand on the floor, steps hang between them. When the steps are small next to the
// totals, the floor is raised so they can be read, and the totals carry a cut to show it.
// items: [name, value, is a total]
function wrFall(items) {
  let at = 0; const bs = items.map(([n, v, total]) => { const a = total ? 0 : at, b = total ? v : at + v; at = b; return { n, v, total, lo: Math.min(a, b), hi: Math.max(a, b), end: b }; });
  const top = Math.max(1, ...bs.map(b => b.hi)), low = Math.min(...bs.map(b => b.total ? b.hi : b.lo)), cut = low > top * .5, fl = cut ? Math.max(0, low - (top - low) * .7) : Math.min(0, low), P = v => Math.max(0, (v - fl) / (top - fl) * 100);
  return `<div class="wr-fall">${bs.map((b, i) => { const lo = b.total ? 0 : P(b.lo), h = P(b.hi) - lo; return `<div style="--i:${i}"><span class="col">${i < bs.length - 1 ? `<u style="bottom:${P(b.end).toFixed(2)}%"></u>` : ''}<span class="sg ${b.total ? (i ? 'end' : 'tot') : b.v < 0 ? 'dn' : 'up'}" style="bottom:${lo.toFixed(2)}%;height:${h.toFixed(2)}%">${b.total && cut ? '<svg class="ct" viewBox="0 0 60 12" preserveAspectRatio="none" aria-hidden="true"><path d="M0 9L10 3L20 9L30 3L40 9L50 3L60 9"/></svg>' : ''}</span><b class="num" style="bottom:${(lo + h).toFixed(2)}%">${b.total ? wrM(b.v) : wrSign(b.v)}</b></span><small>${b.n}</small></div>`; }).join('')}</div>`;
}
// How the year ran against an even pace, in a sentence: ahead early and made up, over late, or steady.
function wrPaceSay(gl) {
  const up = gl.map(m => m.d > 0 && !m.on), N = i => esc(monthName(gl[i].ym)), a = up.indexOf(true); if (a < 0) return 'You never ran ahead of pace.';
  let e = a; while (e < 11 && up[e + 1]) e++;
  if (e === 11) return a ? `You kept pace until ${N(a - 1)}, then ran ahead.` : 'You ran ahead of an even pace all year.';
  const again = up.indexOf(true, e + 1), span = a === e ? `in ${N(a)}` : a ? `from ${N(a)} to ${N(e)}` : `until ${N(e)}`;
  return up[11] ? `You ran ahead of pace ${span}, caught up, then ran ahead again from ${N(again)}.` : `You ran ahead of pace ${span}, then made it up.`;
}
// What made a month's jump: the biggest trip or category in it, or the shop itself when it's under Others.
function wrJump(ym, total) {
  const by = {}; monthTx(ym).forEach(t => { if (t.type === 'exp' && isOutside(t.cat)) (by[t.cat] = by[t.cat] || []).push(t); });
  const [id, list] = Object.entries(by).sort((a, b) => spSum(b[1]) - spSum(a[1]))[0], big = list.slice().sort((a, b) => spendAmt(b) - spendAmt(a))[0], own = id === 'special' && big.m, v = own ? spendAmt(big) : spSum(list), s = own ? big.m : catName(id);
  return (s.length > 18 ? s.slice(0, 17).trim() + '…' : s) + (v < total * .7 ? ' and more' : '');
}
// Spent so far each month against the even pace. The gap is red while ahead of pace and green while below it.
function wrPaceChart(gl, sb) {
  const W = 346, H = innerHeight < 740 ? 185 : 235, L = 2, R = 280, T = 26, B = H - 30, top = Math.max(1, sb, gl[11].c), X = i => L + (R - L) * i / 12, Y = v => B - v / top * (B - T), A = [0].concat(gl.map(m => m.c)), P = [0].concat(gl.map(m => m.g)), pt = (i, v) => `${X(i).toFixed(1)} ${Y(v).toFixed(1)}`;
  const gap = sb > 0 ? wrGap(A, P, 12, pt, 'up', 'dn') : '';
  // Name the months with the biggest jumps, at most three: the trip or category that made each one.
  const jumps = gl.map((m, i) => ({ i, d: m.c - (i ? gl[i - 1].c : 0) })).filter(j => j.d >= top * .12).sort((a, b) => b.d - a.d).slice(0, 3).sort((a, b) => a.i - b.i); let last = null;
  const notes = jumps.map(({ i, d }) => { const s = wrJump(gl[i].ym, d), amt = '+' + wrM(d), w = (s.length + amt.length + 1) * 6.7, x = X(i + 1), right = x - 7 - w < L, x0 = right ? L : x - 7 - w; const to = right ? Math.min(12, Math.ceil(w / ((R - L) / 12))) : i + 1; let y = Y(Math.max(A[to], right ? P[to] : 0)) - 9; if (last && x0 < last.x1 + 6 && Math.abs(y - last.y) < 15) y = last.y - 15; last = { y, x1: x0 + w };
    return `<circle class="jd" cx="${x}" cy="${Y(A[i + 1])}" r="3.500"/><text class="jt" x="${right ? L : x - 7}" y="${y.toFixed(1)}" text-anchor="${right ? 'start' : 'end'}"><tspan class="v">${esc(s)}</tspan> ${amt}</text>`; }).join('');
  const ya = Y(gl[11].c), yp = Y(sb), close = sb > 0 && Math.abs(ya - yp) < 30, m = (ya + yp) / 2, la = close ? (ya < yp ? m - 15 : m + 15) : ya, lp = close ? (ya < yp ? m + 15 : m - 15) : yp, lab = (y, v, s, c) => `<text class="${c}" x="${R + 9}" y="${y}"><tspan class="v">${wrM(v)}</tspan><tspan x="${R + 9}" dy="14">${s}</tspan></text>`;
  return `<svg class="wr-pace" viewBox="0 0 ${W} ${H}" role="img" aria-label="Special Spending so far each month, against an even pace"><path class="ba" d="M${L} ${B}H${R}"/><g class="gp">${gap}</g>${sb > 0 ? `<path class="go" d="M${pt(0, 0)}L${pt(12, sb)}"/>` : ''}<path class="ln" pathLength="1" d="M${A.map((v, i) => pt(i, v)).join('L')}"/><circle class="en" cx="${X(12)}" cy="${ya}" r="5.500"/><g class="jn">${notes}</g>${lab(la - 2, gl[11].c, 'Spent', 'a')}${sb > 0 ? lab(lp - 2, sb, 'Budget', 'p') : ''}${gl.map((m, i) => `<text class="x" x="${(X(i) + X(i + 1)) / 2}" y="${B + 20}" text-anchor="middle">${monthName(m.ym)[0]}</text>`).join('')}</svg>`;
}
function wrYear(y = String(thisYm().slice(0, 4) - 1)) {
  const D = wrYearData(y), n = D.on.length, ny = +D.y + 1, sb = spBudget(D.y), goal = D.target - sb, aim = goal > 0, gap = D.saved - goal, ds = sb - D.special;
  const p1 = wrTop(D.y, D.saved, 'saved', `${D.keep > 0 ? `${D.keep}% of what you earned. ` : ''}You ${aim ? 'hit your target' : 'saved money'} in ${D.hits} of ${n} months.`, { ms: 1800 }) + `<div class="wr-seals">${D.ms.map((m, i) => `<span style="--i:${i}" class="${m.has ? '' : 'no'}${m === D.best ? ' best' : ''}">${wrSeal(m.ym, m.has && wrHit(m.ym))}</span>`).join('')}</div>`
    + wrRows([[`${esc(monthName(D.best.ym))} was your best`, `The most you saved in a month`, wrM(D.best.saved)]]);
  // From the target to what was saved. Without a target for every month, from what came in.
  const ex = D.day, items = aim ? [['Target', goal, 1], Math.abs(D.more) >= 1 && ['Income', D.more], ['Everyday', ex], Math.abs(ds) >= 1 && ['Special', ds], ['Saved', D.saved, 1]] : [['Earned', D.inc, 1], ['Everyday', ex], D.special > 0.5 && ['Special', -D.special], ['Saved', D.saved, 1]];
  const over = D.bud[0], room = D.bud[D.bud.length - 1], times = o => o.ov ? `Over budget in ${o.ov} of ${o.k} months` : 'Within budget every month';
  const why = [[ex, 'Everyday spending'], [ds, esc(SP_NAME)], [D.more, 'Lower income']].sort((a, b) => a[0] - b[0])[0], way = v => Math.abs(v) < 1 ? 'came in on budget' : v < 0 ? `went ${wrM(-v)} over budget` : `came in ${wrM(v)} under budget`, spend = D.special > 0.5 || sb > 0;
  const p2 = wrHead(aim ? 'Target to saved' : 'Earned to saved', !aim ? `You kept ${wrM(D.saved)} of ${wrM(D.inc)}` : Math.abs(gap) < 1 ? 'You ended right on target' : gap > 0 ? `You ended ${wrM(gap)} above target` : `${why[1]} put you ${wrM(-gap)} below target`, !aim ? '' : `Everyday spending ${way(ex)}${!spend ? '' : (ex < 0) === (ds < 0) ? `, and ${esc(SP_NAME)} ${way(ds)}` : `, but ${esc(SP_NAME)} ${way(ds)}`}.`)
    + wrFall(items.filter(Boolean)) + wrRows([over && over.d > 0.5 && [`${esc(over.n)} went over the most`, times(over), wrSign(over.d)], room && room.d < -0.5 && [`${esc(room.n)} helped the most`, times(room), wrSign(room.d)]]);
  // Special Spending: how it built up against an even pace, then what it went on
  const G = D.sp2.slice(0, D.sp2.length > 4 ? 3 : 4), more = D.sp2.slice(G.length), sp = spYear(D.y).total, list = G.map(g => ({ n: g.c.name, s: g.sum, w: hasDates(g.c) ? tripRange(g.c).replace(/ \d{4}$/, '') : '' })).concat(more.length ? { n: `${more.length} more`, s: more.reduce((q, g) => q + g.sum, 0), w: '' } : []), mx = Math.max(1, ...list.map(x => x.s)), gl = wrGlide(D.y);
  const p3 = list.length && wrTop(esc(SP_NAME), sp, 'spent', sb > 0 ? `<b class="${sp > sb ? 't-bad' : 't-good'}">${wrM(Math.abs(sb - sp))} ${sp > sb ? 'over' : 'under'}</b> your ${wrM(sb)} budget. ${wrPaceSay(gl)}` : `Without it, you'd have saved ${wrM(D.gross)}.`, { ms: 1500 }) + wrPaceChart(gl, sb)
    + `<div class="wr-sp">${list.map((x, i) => `<div style="--i:${i}"><b>${esc(x.n)}${x.w ? ` <small>${esc(x.w)}</small>` : ''}</b><b class="num">${wrM(x.s)}</b><i style="--w:${(x.s / mx * 100).toFixed(1)}%"></i></div>`).join('')}</div>`;
  // Next year, net: every month goes to budget, and Special Spending to its own. Without a budget for it, this year's total stands in.
  let g = 0; for (let i = 1; i <= 12; i++) { const m = ny + '-' + pad(i); g += m < thisYm() ? monthFlow(m).gross : projectMonth(m).gross; }
  const all = Array.from({ length: 12 }, (_, i) => wrTarget(ny + '-' + pad(i + 1)) > 0).every(Boolean), nb = spBudget(String(ny)), nsp = Math.max(nb || D.special, spYear(String(ny)).total), net = g - nsp;
  // A year that started part-way is compared by the month.
  const part = n < 12, was = part ? D.saved / n : D.saved, will = part ? net / 12 : net, dg = will - was, top = Math.max(1, will, was), diff = `<b class="${dg < 0 ? 't-bad' : 't-good'}">${wrM(Math.abs(dg))} ${dg < 0 ? 'less' : 'more'}</b>`;
  const p4 = wrTop('Projected for ' + ny, net, 'saved', `${part ? `That's ${wrM(will)} a month, ${Math.abs(dg) < 1 ? 'the same as' : diff + ' than'} the ${n} months you have in ${D.y}` : Math.abs(dg) < 1 ? `The same as ${D.y}` : `${diff} than ${D.y}`}, if you spend all your budgets${nsp > 0.5 ? `, including ${wrM(nsp)} on ${esc(SP_NAME)}` : ''}.`, { ms: 1800 }) + `<div class="wr-cmp">${[[D.y, was], [ny, will]].map(([l, v], i) => `<div style="--i:${i}" class="${i ? 'on' : ''}"><small>${l}</small><span><i style="--w:${(Math.max(0, v) / top * 100).toFixed(1)}%"></i></span><b class="num">${wrM(v)}</b></div>`).join('')}${part ? '<p>Saved a month</p>' : ''}</div>`;
  wrStory('year', 'Your ' + D.y, [['ink', p1], ['ink', p2], p3 && ['ink', p3], all && ny === +thisYm().slice(0, 4) && ['ink', p4],
    ['ink poster', `<canvas id="wrP" width="1080" height="1350" role="img" aria-label="Poster of your ${D.y}"></canvas><label class="wr-hide"><input type="checkbox" id="wrHide"> Hide amounts</label><div class="wr-two"><button class="btn" data-wr="done">Done</button><button class="btn primary" data-wr="save">Save picture</button></div>`, d => { const h = d.querySelector('#wrHide'), draw = () => wrPoster(d.querySelector('#wrP'), D, h.checked); draw(); h.addEventListener('change', draw); }]].filter(Boolean), D.y);
  if (document.fonts) document.fonts.load('400 100px Newsreader').catch(() => {});
}
// The poster is drawn, not a screenshot, so it saves sharp. Hidden amounts become shares and counts.
function wrPoster(cv, D, hide) {
  const g = cv.getContext('2d'), W = 1080, H = 1350, sf = 'Newsreader, Georgia, serif', sa = '"Hanken Grotesk", system-ui, sans-serif', T = (s, x, y, f, c, al = 'left') => { g.font = f; g.fillStyle = c; g.textAlign = al; g.fillText(s, x, y); };
  const fit = (s, w) => { if (g.measureText(s).width <= w) return s; while (s.length > 2 && g.measureText(s + '…').width > w) s = s.slice(0, -1); return s.trim() + '…'; };
  g.fillStyle = '#FAF9F5'; g.fillRect(0, 0, W, H); g.fillStyle = '#DAE3EB'; g.beginPath(); g.roundRect(48, 48, W - 96, 560, 64); g.fill();
  T('My year in money', 100, 132, `600 34px ${sa}`, '#42668A'); T(D.y, 92, 372, `400 270px ${sf}`, '#141413');
  T(hide ? `Kept ${D.keep}% of what I earned` : `Saved ${wrM(D.saved)}, ${D.keep}% of what I earned`, 100, 452, `500 42px ${sa}`, '#3D3D3A');
  D.ms.forEach((m, i) => { const x = 128 + i * 75, y = 535, hit = m.has && wrHit(m.ym); g.beginPath(); for (let a = 0; a <= 120; a++) { const t = a / 120 * 2 * Math.PI, r = 28 + Math.cos(t * 14) * 2; g.lineTo(x + Math.cos(t) * r, y + Math.sin(t) * r); } g.closePath(); if (hit) { g.fillStyle = '#42668A'; g.fill(); } else { g.lineWidth = 2.5; g.strokeStyle = m.has ? '#42668A' : '#A9BACA'; g.stroke(); } T(monthName(m.ym)[0], x, y + 10, `500 28px ${sf}`, hit ? '#FAF9F5' : '#42668A', 'center'); });
  const rows = [['Best month', monthName(D.best.ym), hide ? '' : wrM(D.best.saved) + ' saved'], ['Target hit', `${D.hits} of ${D.on.length} months`, ''], D.cats[0] && ['Most went on', D.cats[0].n, hide ? '' : wrM(D.cats[0].v)], D.sp2[0] && ['Big one', D.sp2[0].c.name, hide ? '' : wrM(D.sp2[0].sum)]].filter(Boolean);
  rows.forEach(([k, v, r], i) => { const y = 724 + i * 140; if (i) { g.fillStyle = '#EAE7DD'; g.fillRect(100, y - 86, W - 200, 2); } T(k, 100, y, `500 32px ${sa}`, '#6C6A64'); g.font = `400 52px ${sf}`; T(fit(v, r ? 400 : 640), 340, y + 4, `400 52px ${sf}`, '#141413'); if (r) T(r, W - 100, y, `600 32px ${sa}`, '#3D3D3A', 'right'); });
  T('Snap Ledger', 100, H - 56, `500 30px ${sf}`, '#6C6A64');
}
async function wrSave() {
  const cv = document.getElementById('wrP'), blob = await new Promise(r => cv.toBlob(r, 'image/png')); if (!blob) return toast("The picture couldn't be made.");
  const file = new File([blob], 'my-year-in-money.png', { type: 'image/png' });
  try { if (navigator.canShare && navigator.canShare({ files: [file] })) { await navigator.share({ files: [file] }); return; } } catch (e) { if (e.name === 'AbortError') return; }
  const v = document.createElement('div'); v.className = 'wr-view'; v.innerHTML = `<img alt="Your poster" src="${cv.toDataURL('image/png')}"><p>Touch and hold the picture to save it.</p><button class="btn" data-wr="unview">Back</button>`; WR.el.appendChild(v);
}
document.addEventListener('click', e => {
  const b = e.target.closest('[data-wr]'); if (!b) return; const el = WR.el;
  switch (b.dataset.wr) {
    case 'week': wrWeek(b.dataset.d); break; case 'month': wrMonth(b.dataset.ym); break; case 'year': wrYear(b.dataset.y); break;
    case 'close': case 'done': wrClose(); break;
    case 'prev': case 'next': if (Date.now() - (el._sw || 0) > 350) el._go(b.dataset.wr === 'next' ? 1 : -1); break;
    case 'trim': wrSaw('month', addMonths(thisYm(), -1)); wrTrim(b.dataset.id, +b.dataset.to); break;
    case 'save': wrSave(); break; case 'unview': b.closest('.wr-view').remove(); break;
  }
});
document.addEventListener('keydown', e => { if (!WR.el) return; if (e.key === 'Escape') wrClose(); else if (e.key === 'ArrowRight') WR.el._go(1); else if (e.key === 'ArrowLeft') WR.el._go(-1); });

/* ---------- the welcome ----------
   What someone new sees first, and what you can show a friend from Settings. Each page has one idea to try:
   spend from today's allowance, add payments from email, bring the month to its target, and see a week's wrap.
   Every figure in it is made up, also when it's opened over your own ledger. */
const WL = { day: 60, left: 17, goal: 2000, save: 1840, buys: [['food', 'Lunch', 9], ['transport', 'Taxi', 18], ['shopping', 'Shoes', 89]],
  mail: [['DBS', 'You paid SGD 6.80 at TOAST BOX using your card ending 4821', 'food', 'Toast Box', 'Food', 'DBS ••4821', 6.8], ['Citi', 'SGD 14.20 was charged at GRAB RIDES on card ending 0937', 'transport', 'Grab', 'Transport', 'Citi ••0937', 14.2], ['PayLah!', 'You sent SGD 38.45 to FAIRPRICE FINEST', 'groceries', 'FairPrice', 'Groceries', 'PayLah!', 38.45]],
  week: [38, 52, 31, 74, 45, 96, 61] };
const wlLevel = lvMake('W'), wlIc = id => `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${CAT_ICONS[id]}</svg>`;
const wlPage = (h, s, play, foot) => `<header class="wr-top"><p class="wr-k wl-br"><img src="icons/logo-180.png" alt="">Snap Ledger</p><h2>${h}</h2><p class="wr-say">${s}</p></header><div class="wl-play">${play}</div>${foot || '<div class="wr-two one"><button class="btn primary" data-wr="next">Next</button></div>'}`;
const wlPanel = (sp, fresh) => { const d = WL.day - sp, over = d < -0.4; return wlLevel({ fresh, over, left: d / WL.day, cur: cur(), big: Math.abs(Math.round(d)).toLocaleString('en-SG'), day: 'Day 14 of 30', of: over ? `${wrM(sp)} spent of ${wrM(WL.day)} allowance` : `of ${wrM(WL.day)} allowance`, spent: over ? '' : sp > 0.4 ? `${wrM(sp)} spent` : 'Nothing spent yet' }); };
// Tomorrow's allowance, by the same rule as Stats: spending above plan is shared over the days left, down to half a day's budget.
function wlTomorrow(sp) {
  const t = (WL.day * WL.left - sp) / (WL.left - 1), low = WL.day * ALLOW_FLOOR;
  return !sp ? 'Tap one to buy it.' : t < low ? `Tomorrow drops to ${wrM(low)}, and the rest comes out of your savings.` : Math.round(t) < WL.day ? `Tomorrow drops to ${wrM(t)}, so the month stays on budget.` : `Tomorrow ${sp > WL.day ? 'still ' : ''}starts at ${wrM(WL.day)}${sp > WL.day ? '' : ' again'}.`;
}
function wlOpen() {
  const own = !S.demo, max = 110, over = (v, i) => v > (i > 4 ? 80 : 60), lim = 460, under = lim - WL.week.reduce((a, b) => a + b, 0);
  const pages = [
    wlPage('Know what you can spend today.', 'Your monthly budget becomes one number a day. Go on, spend some.',
      `<div class="sec wl-liq"></div><p class="wl-tm" aria-live="polite"></p><div class="wl-buys">${WL.buys.map(([ic, n, v]) => `<button data-wl="buy" data-v="${v}">${wlIc(ic)}<b>${n}</b><span class="num">${wrM(v)}</span></button>`).join('')}</div><button class="lnk wl-un" data-wl="unbuy" disabled>Undo</button>`),
    wlPage('Payments log themselves.', 'Your bank already emails you about each payment. Snap Ledger turns those emails into entries.',
      `<div class="sec wl-mail">${WL.mail.map(([bank, raw, ic, m, cat, acc, v], i) => `<div class="wl-m" style="--i:${i}"><p><b>${bank}</b> ${raw}</p><div><span class="crow-ic">${wlIc(ic)}</span><span class="wl-mt"><b>${m}</b><small>${cat} · ${acc}</small></span><b class="num">${money(v, 2)}</b><span class="wl-ck">${CHECK_SVG}</span></div></div>`).join('')}<button class="btn primary wide" data-wl="add">Add all 3</button></div><p class="wl-fine">It reads DBS, PayLah! and Citi alerts. For any other bank, use a screenshot.</p>`),
    wlPage('See how the month ends before it does.', 'Drag to spend a little less each day, and watch your savings.',
      `<div class="sec wl-sv"><p class="wr-fig"><span class="num" id="wl-g"></span></p><p class="wl-tm">saved by the end of the month</p><div class="track lg"><div class="fill" id="wl-f"></div></div><p class="wl-hit" id="wl-h" aria-live="polite"></p><div class="wi"><div class="wi-h"><label for="wl-r">If you spend <b class="num" id="wl-d"></b></label></div><input type="range" class="sl" id="wl-r" min="0" max="${WL.day * 2}" value="${WL.day}"></div></div>`),
    wlPage('Every week, month and year gets a wrap.', 'What went well, what didn’t, and what it did to your savings.',
      `<p class="wl-wk"><span>Your week</span><b class="num t-good">${wrM(under)} under</b></p><div class="wr-days">${WL.week.map((v, i) => `<div style="--i:${i}"><span class="col"><i class="al" style="bottom:${(i > 4 ? 80 : 60) / max * 100}%"></i><span class="st${over(v, i) ? ' ov' : ''}" style="height:${(v / max * 100).toFixed(1)}%">${over(v, i) ? `<b class="num">+${v - (i > 4 ? 80 : 60)}</b>` : ''}</span></span><small>${wrWd[(i + 1) % 7].slice(0, 3)}</small></div>`).join('')}</div>${wrRows([['Projected savings', `${wrMv('good', `Up ${wrM(under)} from last week`, true)}`, wrM(WL.goal + under)]])}`,
      `<p class="wl-fine">Free, with no ads and no sign-up. It never asks for your bank login, and your spending stays on this phone.</p><div class="wr-two">${own ? '<button class="btn" data-wr="done">Done</button><button class="btn primary" data-wl="share">Share with a friend</button>' : '<button class="btn" data-wr="done">Look around</button><button class="btn primary" data-wl="start">Start my ledger</button>'}</div>`)
  ];
  const bought = []; let shown = 0, run = 0;
  const spend = d => { const box = d.querySelector('.wl-liq'), to = bought.reduce((a, b) => a + b, 0), from = shown, t0 = performance.now(), me = ++run;
    d.querySelector('.wl-tm').textContent = wlTomorrow(to); d.querySelector('.wl-un').disabled = !bought.length;
    const step = t => { if (me !== run || !box.isConnected) return; const p = wrStill() ? 1 : Math.min(1, Math.max(0, (t - t0) / 520)); shown = from + (to - from) * wrEase(p); box.innerHTML = wlPanel(shown); if (p < 1) requestAnimationFrame(step); }; requestAnimationFrame(step); };
  wrStory('welcome', 'What Snap Ledger does', [
    ['ink', pages[0], d => { bought.length = 0; shown = 0; run++; d.querySelector('.wl-liq').innerHTML = wlPanel(0, true); d.querySelector('.wl-tm').textContent = wlTomorrow(0); }],
    ['ink', pages[1]], ['ink', pages[2], wlDrag], ['ink', pages[3]]]);
  WR.el.addEventListener('click', e => {
    const b = e.target.closest('[data-wl]'); if (!b) return; const d = b.closest('.wr-in');
    switch (b.dataset.wl) {
      case 'buy': if (bought.length < 40) bought.push(+b.dataset.v); spend(d); break;
      case 'unbuy': bought.pop(); spend(d); break;
      case 'add': b.closest('.wl-mail').classList.add('done'); b.disabled = true; b.innerHTML = `${CHECK_SVG}${money(WL.mail.reduce((n, x) => n + x[6], 0), 2)} logged in one tap`; break;
      case 'share': wlShare(b); break;
      case 'start': if (isIOS() && !isStandalone()) wlHome(); else { wrClose(); openSheet({ kind: 'level' }); } break;
    }
  });
  WR.el.addEventListener('input', e => { if (e.target.id === 'wl-r') wlDrag(WR.el); });
}
// The month's end at another daily spend, like the slider under projected savings.
function wlDrag(d) {
  const q = s => d.querySelector(s), r = q('#wl-r'), g = WL.save + (WL.day - r.value) * (WL.left - 1), hit = g >= WL.goal, h = q('#wl-h');
  r.style.setProperty('--p', r.value / r.max * 100 + '%'); q('#wl-d').textContent = `${wrM(+r.value)} a day`; q('#wl-g').textContent = wrM(g);
  q('#wl-f').style.width = Math.min(100, g / WL.goal * 100) + '%'; q('#wl-f').className = 'fill ' + (hit ? 'good' : 'warn');
  const say = g === WL.goal ? 'On target' : hit ? `${wrM(g - WL.goal)} above target` : `${wrM(WL.goal - g)} short of target`;
  if (h.textContent !== say) { const was = h.classList.contains('t-good'); h.textContent = say; h.className = `wl-hit ${hit ? 't-good' : 't-warn'}${hit && !was ? ' pop' : hit && h.classList.contains('pop') ? ' pop' : ''}`; }
}
async function wlShare(b) {
  const url = location.origin + location.pathname, say = t => { const was = b.textContent; b.textContent = t; setTimeout(() => { b.textContent = was; }, 2200); };
  try { if (navigator.share) { await navigator.share({ title: 'Snap Ledger', text: 'Know what you can spend today.', url }); return; } } catch (e) { if (e.name === 'AbortError') return; }
  try { await navigator.clipboard.writeText(url); say('Link copied'); } catch (e) { say("Couldn't copy it"); }
}
// On an iPhone the Home Screen app keeps its own data, so a ledger should start there and not in Safari.
function wlHome() {
  const steps = ['Tap <b>Share</b> in Safari. If you don’t see it, tap <b>•••</b> first.', 'Choose <b>Add to Home Screen</b>.', 'Open Snap Ledger from the new icon and start there.'];
  wrOpen('wr-welcome one', `<div class="wr-pg"><div class="wr-in">${wlPage('Put it on your Home Screen first.', 'It then opens like any other app, works offline and keeps its own data, separate from Safari.', `<ol class="sec wl-home">${steps.map((s, i) => `<li><span>${i + 1}</span><p>${s}</p>${i ? '' : SHARE_SVG}</li>`).join('')}</ol>`, '<div class="wr-two one"><button class="btn" data-wl="stay">Carry on in Safari</button></div>')}</div></div>`, 'Put Snap Ledger on your Home Screen');
  WR.el.querySelector('[data-wl=stay]').addEventListener('click', () => { wrClose(); openSheet({ kind: 'level' }); });
}

/* ---------- undo for anything ----------
   After each tap or finished field, what's stored is compared with what it was. A difference becomes one
   step back, named after what changed, and undoing it saves the earlier version the same way any change is
   saved. The list you're reviewing counts too, so its edits can be undone. Steps last until the app closes. */
const Undo = { back: [], fwd: [], last: null, root: null, said: '' };
const UNDO_MAX = 50;
// Kept as text, one piece per month, and unchanged pieces are shared between steps, so a long ledger stays light.
function undoShot() {
  const L = Undo.last, D = data(), I = S.imp, { lastBackup, wraps, ...settings } = D.settings || {};
  const keep = (now, was) => now === was ? was : now, months = {};
  Object.keys(D.months).forEach(ym => { months[ym] = keep(JSON.stringify(D.months[ym].txns || []), L && L.months[ym]); });
  const imp = I.status !== 'review' ? '' : JSON.stringify({ status: I.status, rows: I.rows, groups: I.groups, skipped: I.skipped, notes: I.notes, source: I.source, fromInbox: I.fromInbox, accountId: I.accountId }, (k, v) => k === 'open' || k === 'look' || k === 'invalid' ? undefined : v);
  return { settings: keep(JSON.stringify(settings), L && L.settings), months, pend: S.inbox && S.inbox.pending ? S.inbox.pending.slice() : null, imp: keep(imp, L && L.imp) };
}
const undoMonths = (a, b) => [...new Set(Object.keys(a.months).concat(Object.keys(b.months)))].filter(ym => (a.months[ym] || '[]') !== (b.months[ym] || '[]'));
// Payments that arrived meanwhile aren't something you did, so only ones that left the waiting list count.
const pendGone = (a, b) => a.pend && b.pend ? a.pend.filter(p => !b.pend.some(x => x.id === p.id)) : [];
function undoName(a, b) {
  const p = {}, q = {}; undoMonths(a, b).forEach(ym => { JSON.parse(a.months[ym] || '[]').forEach(t => { p[t.id] = t; }); JSON.parse(b.months[ym] || '[]').forEach(t => { q[t.id] = t; }); });
  const nm = t => t.type === 'adj' ? `${accShort(t.acc)} balance` : t.m || (t.cat ? catName(t.cat) : 'entry'), eq = (x, y) => JSON.stringify(x) === JSON.stringify(y);
  const add = Object.keys(q).filter(i => !p[i]).map(i => q[i]), del = Object.keys(p).filter(i => !q[i]).map(i => p[i]), mod = Object.keys(q).filter(i => p[i] && !eq(p[i], q[i])).map(i => q[i]);
  if (add.length === 1 && add[0].type === 'adj') return `${add[0].amt ? 'Updated' : 'Confirmed'} ${accShort(add[0].acc)}`;
  if (add.length) return add.length === 1 ? `Added ${nm(add[0])}` : `Added ${add.length} entries`;
  if (del.length) return del.length === 1 ? `Deleted ${nm(del[0])}` : `Deleted ${del.length} entries`;
  if (mod.length) return mod.length === 1 ? `Changed ${nm(mod[0])}` : `Changed ${mod.length} entries`;
  if (a.settings !== b.settings) {
    const s = JSON.parse(a.settings), z = JSON.parse(b.settings), diff = (x, y) => y.filter(c => !x.some(o => o.id === c.id));
    const more = diff(s.categories, z.categories)[0], less = diff(z.categories, s.categories)[0]; if (more || less) return more ? `Added ${more.name}` : `Removed ${less.name}`;
    const cat = z.categories.find(c => !eq(c, s.categories.find(x => x.id === c.id)));
    if (cat) { const o = s.categories.find(x => x.id === cat.id); return o.budget !== cat.budget ? `${cat.name} budget changed` : o.freq !== cat.freq ? `${cat.name} is now ${cat.freq === 'monthly' ? 'monthly' : 'daily'}` : `Changed ${cat.name}`; }
    if (!eq(z.accounts, s.accounts)) { const n = z.accounts.length - s.accounts.length; return n > 0 ? 'Added a card' : n < 0 ? 'Deleted a card' : 'Changed a card'; }
    const pl = (z.plans || []).length - (s.plans || []).length; if (pl) return pl > 0 ? 'Added a budget' : 'Removed a budget';
    if (!eq(z.plans, s.plans)) return 'Budget changed';
    if (!eq(z.spBudgets, s.spBudgets)) return `${SP_NAME} budget changed`;
    if (!eq(z.off, s.off)) { const x = s.off || [], y = z.off || [], on = y.filter(d => !x.includes(d)), l = on.length ? on : x.filter(d => !y.includes(d)); return `${l.length === 1 ? wrDay(l[0]) : l.length + ' days'} ${on.length ? 'off' : 'back on'} budget`; }
    if (z.expIncome !== s.expIncome) return 'Expected income changed';
    if (!eq(z.categories, s.categories)) return 'Categories reordered';
    return 'Changed a setting';
  }
  const g = pendGone(a, b).length; if (g) return `Discarded ${g} payment${g === 1 ? '' : 's'}`;
  return 'Edited the review list';
}
function undoCheck() {
  const said = Undo.said; Undo.said = '';
  if (!data().settings) return;
  // Another ledger, after starting yours or restoring a backup, begins with nothing to undo.
  if (Undo.root !== data()) { Object.assign(Undo, { back: [], fwd: [], last: null, root: data() }); Undo.last = undoShot(); undoBtn(); return; }
  const a = Undo.last, b = undoShot(); Undo.last = b;
  const stored = a.settings !== b.settings || undoMonths(a, b).length || pendGone(a, b).length;
  if (!stored && a.imp === b.imp) return;
  // Opening or closing the review isn't a change. Leaving it drops steps that only edited its list.
  if (!b.imp) Undo.back = Undo.back.filter(x => !x.list);
  if (!stored && !(a.imp && b.imp)) { undoBtn(); return; }
  const name = undoName(a, b); Undo.back.push({ a, b, name, list: !stored }); if (Undo.back.length > UNDO_MAX) Undo.back.shift(); Undo.fwd = [];
  undoBtn(); if (!stored) return;
  // Where the app already said something more useful than "Saved.", keep its words.
  const msg = said && !/^(Saved|Deleted|Budgets saved|Budget removed)\.$/.test(said) ? said : name;
  const say = () => toast(msg, { label: 'Undo', fn: undoGo }); if (okClose) S.afterOk = say; else say();
}
// Puts back only what this step changed, then saves it.
function undoApply(from, to) {
  const D = data();
  undoMonths(from, to).forEach(ym => { D.months[ym] = { month: ym, txns: JSON.parse(to.months[ym] || '[]') }; saveMonth(ym); });
  if (from.settings !== to.settings) { const { lastBackup: lb, wraps } = D.settings; Object.keys(D.settings).forEach(k => { delete D.settings[k]; }); Object.assign(D.settings, JSON.parse(to.settings)); if (lb) D.settings.lastBackup = lb; if (wraps) D.settings.wraps = wraps; saveSettings(); }
  const back = pendGone(from, to), again = pendGone(to, from);
  if (S.inbox && S.inbox.pending && (back.length || again.length)) { const gone = new Set(back.map(p => p.id)); S.inbox.pending = S.inbox.pending.filter(p => !gone.has(p.id)).concat(again.filter(p => !S.inbox.pending.some(x => x.id === p.id))); saveInbox(); }
  if (from.imp !== to.imp && undoShot().imp === from.imp) {
    if (to.imp) { const I = JSON.parse(to.imp); (I.groups || []).forEach(g => { g.thumb = ''; }); Object.assign(S.imp, I); S.tab = 'import'; } else resetImport();
  }
  if (S.filterCat && !catById(S.filterCat)) S.filterCat = null;
  if (S.filterAcc && !accById(S.filterAcc)) S.filterAcc = null;
  Undo.last = undoShot();
  if (S.sheet) { if (['settings', 'stat', 'special', 'off'].includes(S.sheet.kind)) renderSheet(); else closeSheet(); }
  const y = window.scrollY; render(); window.scrollTo(0, y);
}
function undoGo() { const x = Undo.back.pop(); if (!x) return; Undo.fwd.push(x); undoApply(x.b, x.a); toast(`Undone: ${x.name}`, { label: 'Redo', fn: redoGo }); Undo.said = ''; }
function redoGo() { const x = Undo.fwd.pop(); if (!x) return; Undo.back.push(x); undoApply(x.a, x.b); toast(`Redone: ${x.name}`, { label: 'Undo', fn: undoGo }); Undo.said = ''; }
const undoHtml = () => { const x = Undo.back[Undo.back.length - 1]; return `<button class="icon-btn" id="undo" data-act="undo" aria-label="${x ? 'Undo: ' + esc(x.name) : 'Nothing to undo'}"${x ? '' : ' disabled'}><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.900" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M9 5L4.500 9.500 9 14M5 9.500h9a5 5 0 0 1 0 10h-3"/></svg></button>`; };
function undoBtn() { const b = $('#undo'); if (b) b.outerHTML = undoHtml(); }
['click', 'change'].forEach(ev => document.addEventListener(ev, () => { setTimeout(undoCheck, 0); }));

/* ---------- one place for the days ---------- */
function daysFold(P) {
  const ids = P.totalB ? new Set((P.daily.length ? P.daily : P.withB).map(x => x.id)) : null, d = P.totalB ? P.daily : [];
  const cal = P.future ? '' : `<div class="sec-h"><h3>Day by day</h3>${P.monthly.length && P.daily.length ? '<span class="sec-r">Daily categories</span>' : ''}</div>${calendar(P.ym, ids ? (k => ids.has(k)) : (k => !isOutside(k)), d.length ? (iso => d.reduce((n, x) => n + dayShare(x, iso), 0)) : null, 'all')}${wrWeekRow(P.ym)}${atLeast('budget') && budgetFull(P.ym).some(c => !isMonthly(c)) ? `<button class="lnk off-go" data-act="off-open">${offIn(P.ym) ? `${offIn(P.ym)} day${offIn(P.ym) === 1 ? '' : 's'} off budget` : 'Take days off the budget'}</button>` : ''}`;
  const cats = m => { const b = budgetCats(m); return b.length ? b : P.withB; };
  const tr = trendChart(P.ym, P.totalB ? ((k, m) => cats(m).some(x => x.id === k)) : (k => !isOutside(k)), m => !P.totalB || !budgetCats(m).length ? 0 : cats(m).reduce((n, x) => n + x.budget, 0));
  return `<details class="days" id="days"${S.daysOpen ? ' open' : ''}><summary class="hero-link"><span>${P.future ? 'Last six months' : 'Day by day and last six months'}</span>${CHEV}</summary><div class="days-in">${cal}<div class="sec-h" style="margin-top:20px"><h3>Last six months</h3></div>${tr}</div></details>`;
}
document.addEventListener('toggle', e => { if (e.target.id === 'days') S.daysOpen = e.target.open; }, true);

/* ---------- projected savings at another daily spend ----------
   The savings figure itself moves with the slider, so there's only one projection. */
function wiSlider(ym, cur) {
  const P = cur.paced, left = onDays(ym, +todayISO().slice(8, 10) + 1, daysIn(ym)); if (ym !== thisYm() || !P || left < 1) return '';
  const d0 = Math.round(P.daily0), max = Math.max(10, Math.ceil(d0 * 2 / 5) * 5);
  return `<div class="wi"><div class="wi-h"><label for="wi-r" id="wi-l">If you spend <b class="num">${money(d0)} a day</b></label><span id="wi-b">Your daily budget</span><button class="lnk" id="wi-x" data-act="wi-reset" aria-label="Reset to your daily budget" hidden>Reset</button></div><input type="range" class="sl" id="wi-r" min="0" max="${max}" value="${d0}" data-d0="${d0}" data-left="${left}" data-g="${cur.gross}" data-n="${cur.saved}" data-t="${saveTarget(ym)}" style="--p:${d0 / max * 100}%"></div>`;
}
document.addEventListener('input', e => {
  const r = e.target; if (r.id !== 'wi-r') return; const D = r.dataset, x = +r.value, sec = $('#savings'), q = s => sec.querySelector(s);
  const diff = (D.d0 - x) * D.left, g = +D.g + diff, t = +D.t, hit = t && g >= t - 0.5, tone = !t ? '' : hit ? 'good' : g < 0 ? 'bad' : 'warn'; r.style.setProperty('--p', x / r.max * 100 + '%'); moneyDp = 0;
  try {
    $('#wi-l').innerHTML = `If you spend <b class="num">${money(x)} a day</b>`;
    $('#wi-b').hidden = x !== +D.d0; $('#wi-x').hidden = x === +D.d0;
    q('.hero-big .num').textContent = money(Math.abs(g)); q('.hero-big small').textContent = `${g < 0 ? 'gross shortfall' : 'gross savings'}, projected`; q('.hero-big').classList.toggle('t-bad', g < 0);
    if (t) { const f = q('.track .fill'); f.style.width = Math.max(0, Math.min(100, g / t * 100)) + '%'; f.className = 'fill ' + tone; q('.sv-cap').innerHTML = `<span class="t-${tone}">${Math.abs(g - t) <= 0.5 ? 'On target' : hit ? `${money(g - t)} above target` : `${money(t - g)} short of target`}</span>`; }
    q('.net .num').textContent = money(+D.n + diff);
  } finally { moneyDp = null; }
});

/* ---------- a budget against the one before it ---------- */
const prevPlan = p => { const l = plans(), i = l.indexOf(p); return p ? { p: i > 0 ? l[i - 1] : null } : null; };
const expIn = p => cats().filter(c => c.type === 'exp').map(c => catIn(c, p));
function chg(now, was, good) {
  const d = Math.round(now) - Math.round(was); if (!d) return ''; const pc = Math.abs(was) > 0.5 ? Math.abs(d) / Math.abs(was) * 100 : null;
  return `<span class="chg num${good ? (d > 0) === (good > 0) ? ' g' : ' b' : ''}">${d > 0 ? '+' : '−'}${money(Math.abs(d), 0)}${pc === null ? ', new' : ` (${d > 0 ? '+' : '−'}${pc < 1 ? pc.toFixed(1) : Math.round(pc)}%)`}</span>`;
}
function budgetCmp(p, typed) {
  const pr = prevPlan(p), now = {}, was = {}; expIn(p).forEach(c => now[c.id] = c.budget > 0 ? c.budget : 0); if (pr) expIn(pr.p).forEach(c => was[c.id] = c.budget > 0 ? c.budget : 0); if (typed) Object.assign(now, typed.b);
  const sum = o => Object.values(o).reduce((a, b) => a + b, 0), T = sum(now), W = sum(was), inc = typed && typed.inc != null ? typed.inc : incomeIn(p), inc0 = pr ? incomeIn(pr.p) : 0;
  const o = { cats: {}, total: money(T, 0), dTotal: pr ? chg(T, W) : '', save: inc ? (inc < T ? '−' : '') + money(Math.abs(inc - T), 0) : '', dSave: pr && inc && inc0 ? chg(inc - T, inc0 - W, 1) : '', was, vs: pr ? planName(pr.p).replace(/^[UF]/, x => x.toLowerCase()) : '' };
  Object.keys(now).forEach(k => o.cats[k] = pr ? chg(now[k], was[k] || 0) : ''); return o;
}
function budgetLive() {
  const p = openPlan(), b = {}; document.querySelectorAll('.bg-row input[data-set="budget"]').forEach(i => { const v = parseAmt(i.value); b[i.dataset.id] = v > 0 ? v : 0; }); const n = $('#s-inc'), v = n ? parseAmt(n.value) : 0;
  const C = budgetCmp(p, { b, inc: n ? (v > 0 ? v : 0) : null }), put = (id, h) => { const e = document.getElementById(id); if (e) e.innerHTML = h; };
  Object.keys(C.cats).forEach(k => put('bd-' + k, C.cats[k])); put('bgt-total', C.total); put('bd-total', C.dTotal); put('bgt-save', C.save || 'Not set'); put('bd-save', C.dSave);
}
document.addEventListener('input', e => { if (e.target.closest && (e.target.closest('.bg-row') || e.target.id === 's-inc')) budgetLive(); });

/* ---------- before you add it ----------
   Works out the figures as if the entry were already in, with the app's own sums, then takes it out again.
   They show in two short lines at the right of the amount box, so nothing below moves. */
function preview() {
  const s = S.sheet, el = $('#q-after'); if (!el || !s) return;
  const kind = $('#f-kind').value, v = calcAmt($('#f-amt').value), d = $('#f-date').value, cat = $('#f-cat').value, show = (a, b) => { const h = a && `<span>${a}</span> <span>${b}</span>`; if (el._h !== h) { el.innerHTML = h; el._h = h; } }, left = n => `Leaves <b>${money(Math.max(0, n))}</b>`, bad = s => `<b class="t-bad">${s}</b>`;
  if (!(v > 0) || !(kind === 'exp' || kind === 'sp') || !/^\d{4}-\d\d-\d\d$/.test(d) || !catById(cat)) return show('');
  if (ymOf(d) !== thisYm()) return show('Counts in', esc(monthName(ymOf(d))));
  const by = $('#f-ow').value, oa = parseAmt($('#f-owa').value), ym = ymOf(d), M = mo()[ym] || (mo()[ym] = { month: ym, txns: [] }), was = M.txns;
  const rec = { id: 'preview', d, amt: round2(v), type: 'exp', acc: $('#f-acc').value, cat }; if (by) rec.owed = { by, amt: isFinite(oa) && oa > 0 ? Math.min(oa, v) : v };
  moneyDp = 0;
  try {
    M.txns = was.filter(t => t.id !== s.id).concat(rec);
    const P = monthPlan(ym), c = P.withB.find(x => x.id === cat);
    if (kind === 'sp') return show('Daily allowance', 'stays the same');
    if (!c) return show('');
    if (isMonthly(c)) { const l = c.budget - P.sp[cat]; return show(l < -0.5 ? bad(money(-l) + ' over budget') : left(l), 'this month'); }
    const l = P.perDay - P.todaySp, nx = P.day < P.days && !isOff(ym + '-' + pad(P.day + 1)) ? dayLimit(ym + '-' + pad(P.day + 1)) : null;
    if (d !== todayISO() || P.off) show(left(c.budget - P.sp[cat]), 'this month');
    else if (l >= -0.5) show(left(l), 'for today');
    else show(bad(money(-l) + ' over today'), nx ? money(nx.limit) + ' tomorrow' : '');
  } finally { M.txns = was; moneyDp = null; }
}
['input', 'change', 'click'].forEach(ev => document.addEventListener(ev, () => preview()));
document.addEventListener('click', e => {
  const b = e.target.closest('[data-act]'); if (!b) return;
  if (b.dataset.act === 'undo') undoGo();
  else if (b.dataset.act === 'wi-reset') { const r = $('#wi-r'); r.value = r.dataset.d0; r.dispatchEvent(new Event('input', { bubbles: true })); r.focus({ preventScroll: true }); }
  else if (b.dataset.act === 'find-open') { S.find = true; render(); const i = $('#l-q'); if (i) i.focus({ preventScroll: true }); }
  else if (b.dataset.act === 'find-close') { S.find = false; S.q = ''; render(); }
});

/* ---------- less on each screen ----------
   Explanations sit behind a small i beside the title, and long history folds into one row. */
const iBtn = k => `<button class="ib" data-act="info" data-id="${k}" aria-label="How this works" aria-expanded="${S.info === k}" aria-controls="i-${k}"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" aria-hidden="true"><circle cx="12" cy="12" r="8.500"/><path d="M12 11.500v4.500M12 8h.01"/></svg></button>`;
const info = (k, body) => `<div class="ib-b" id="i-${k}"${S.info === k ? '' : ' hidden'}>${body}</div>`;
const fold = (k, label, body) => body ? `<details class="days" data-fold="${k}"${S.fold && S.fold[k] ? ' open' : ''}><summary class="hero-link"><span>${label}</span>${CHEV}</summary><div class="days-in">${body}</div></details>` : '';
document.addEventListener('toggle', e => { const k = e.target.dataset && e.target.dataset.fold; if (k) (S.fold = S.fold || {})[k] = e.target.open; }, true);
document.addEventListener('click', e => {
  const b = e.target.closest('[data-act="info"]'); if (!b) return; const k = b.dataset.id, was = S.info; S.info = was === k ? null : k;
  document.querySelectorAll('.ib-b').forEach(x => { x.hidden = x.id !== 'i-' + S.info; }); document.querySelectorAll('.ib').forEach(x => x.setAttribute('aria-expanded', x.dataset.id === S.info));
});
// Settings: each group is a row that opens, with the four category lists together in one.
function foldSettings(el) {
  const open = S.fold = S.fold || {}, done = el.querySelector(':scope > .sheet-actions:last-child'), kids = [...el.children].slice(2).filter(x => x !== done); let box = null, name = '';
  kids.forEach(x => {
    if (x.classList.contains('sub-h')) {
      const t = x.textContent.trim(), cat = /categor/i.test(t), n = cat ? 'Categories' : t === 'Scanning' ? 'About and scanning' : t;
      if (!box || n !== name) {
        name = n; const k = 'set-' + n, d = document.createElement('details'), s = document.createElement('summary'), sub = n === 'Your data' ? (st().lastBackup ? '' : 'Never backed up') : n === 'Payments from email' && inboxOn() ? 'Connected' : '';
        d.className = 'set-g'; d.dataset.fold = k; d.open = !!open[k] || (n === 'Payments from email' && !!(S.inbox && S.inbox.error)); if (x.id) d.id = x.id;
        s.innerHTML = `<b>${esc(n)}</b><small>${esc(sub)}</small>${CHEV}`; d.append(s); box = document.createElement('div'); d.append(box); el.insertBefore(d, x);
      }
      if (cat) box.append(x); else x.remove();
    } else if (box) box.append(x);
  });
}


async function boot() {
  render();
  await Store.init();
  undoCheck();
  try { const pre = new Image(); pre.src = OK_BUNNY; } catch (e) {}
  if (S.demo && S.mode === 'device' && !lsGet('snapledger:welcomed')) wlOpen();
  renderBanner();
  window.addEventListener('pagehide', () => { S.leaving = true; });
  window.addEventListener('pageshow', () => { S.leaving = false; });
  checkInbox(false);
  document.addEventListener('visibilitychange', () => { if (document.visibilityState === 'visible') checkInbox(false); });
  if ('serviceWorker' in navigator && (location.protocol === 'https:' || location.hostname === 'localhost' || location.hostname === '127.0.0.1')) {
    const hadController = !!navigator.serviceWorker.controller;
    let reloading = false;
    // A new version took over: reload into it, unless you're in the middle of something.
    navigator.serviceWorker.addEventListener('controllerchange', () => {
      if (!hadController || reloading) return;
      if (S.imp.status !== 'idle' || S.sheet || S.imp.files.length || (S.imp.text || '').trim()) { toast('An update is ready. It loads the next time you open the app.'); return; }
      reloading = true; S.leaving = true; location.reload();
    });
    navigator.serviceWorker.register('sw.js', { updateViaCache: 'none' }).then(reg => {
      // Home Screen apps often resume without reloading, so look for updates whenever the app comes back.
      document.addEventListener('visibilitychange', () => { if (document.visibilityState === 'visible') reg.update().catch(() => {}); });
    }).catch(() => {});
  }
}
boot();
if (/[?&]debug\b/.test(location.search)) window.__snap = { prepImage, tsvToText, initOcr, ocrCall: (m, t) => ocrCall(m, t), S, celebrate };
})();
