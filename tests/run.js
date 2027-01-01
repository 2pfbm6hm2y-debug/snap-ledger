// Drives the app in Chromium with a made-up ledger stored on the "phone", and checks what's saved afterwards.
// Run: npm i --no-save playwright && node tests/run.js        (SHOTS=/some/folder saves screenshots)
const http = require('http'), fs = require('fs'), path = require('path'), assert = require('assert');
const { chromium } = require('playwright');
const F = require('./fixture');
const ROOT = path.join(__dirname, '..'), TYPES = { html: 'text/html', js: 'text/javascript', css: 'text/css', woff2: 'font/woff2', webp: 'image/webp', png: 'image/png', wasm: 'application/wasm', webmanifest: 'application/json' };
const server = http.createServer((q, r) => {
  const f = path.join(ROOT, decodeURIComponent(q.url.split('?')[0]).replace(/\/$/, '/index.html'));
  fs.readFile(f, (e, b) => { r.writeHead(e ? 404 : 200, { 'content-type': TYPES[f.split('.').pop()] || 'application/octet-stream' }); r.end(e ? '' : b); });
});
const NOW = new Date('2027-01-14T12:00:00+08:00'), SHOTS = process.env.SHOTS;
let browser, base;
const errors = [];

async function open(opt = {}) {
  const c = await browser.newContext({ viewport: { width: opt.w || 390, height: opt.h || 844 }, colorScheme: opt.dark ? 'dark' : 'light', ...(opt.ua ? { userAgent: opt.ua } : {}), hasTouch: true, timezoneId: 'Asia/Singapore', locale: 'en-SG', reducedMotion: opt.motion ? 'no-preference' : 'reduce', serviceWorkers: opt.sw ? 'allow' : 'block' });
  if (opt.keyboard) await c.addInitScript(() => { window._vv = Object.assign(new EventTarget(), { offsetTop: 0, scale: 1, height: innerHeight }); Object.defineProperty(window, 'visualViewport', { get: () => window._vv }); });
  // The pop-up on days off shows once, so tests start after it unless they ask for it.
  if (!opt.tip) await c.addInitScript(() => { try { localStorage.setItem('snapledger:tip-off', '1'); } catch (e) {} });
  const p = await c.newPage();
  p.setDefaultTimeout(5000);
  p.on('pageerror', e => errors.push(e.stack.slice(0, 400)));
  await p.clock.setFixedTime(opt.now ? new Date(opt.now) : NOW);
  await c.route('https://inbox.invalid/**', r => r.fulfill({ status: 200, contentType: 'application/json', headers: { 'access-control-allow-origin': '*' }, body: JSON.stringify({ items: [], now: Math.floor(NOW / 1000) }) }));
  if (!opt.empty) {
    // Store the ledger from a blank page on the same address, then open the app on it.
    await c.route('**/seed', r => r.fulfill({ status: 200, contentType: 'text/html', body: '<p>seed' }));
    await p.goto(base + 'seed');
    await p.evaluate(([F, noInbox]) => new Promise((res, rej) => {
      const r = indexedDB.open('snapledger', 1); r.onupgradeneeded = () => r.result.createObjectStore('kv');
      r.onsuccess = () => { const t = r.result.transaction('kv', 'readwrite'), s = t.objectStore('kv'); s.put(F.settings, 'settings'); Object.keys(F.months).forEach(k => s.put(F.months[k], 'month:' + k)); if (!noInbox) s.put(F.inbox, 'inbox'); t.oncomplete = () => { r.result.close(); res(); }; t.onerror = rej; };
    }), [opt.data || F, !!opt.noInbox]);
  }
  await p.goto(base);
  await p.waitForSelector(opt.empty ? '.wr-welcome' : opt.ready || '#liq');
  p.text = async s => (await p.innerText(s)).replace(/\s+/g, ' ').trim();
  p.tab = t => p.click(`[data-tab=${t}]`);
  p.saved = () => p.evaluate(() => new Promise(res => setTimeout(() => { const r = indexedDB.open('snapledger', 1); r.onsuccess = () => { const s = r.result.transaction('kv').objectStore('kv'), k = s.getAllKeys(), v = s.getAll(); v.onsuccess = () => { r.result.close(); res(Object.fromEntries(k.result.map((x, i) => [x, v.result[i]]))); }; }; }, 120)));
  p.amt = v => p.fill('#f-amt', String(v));
  // Stands in for the phone's keyboard, which covers the bottom of the page without resizing it. 0 puts it away.
  p.keyboardUp = h => p.evaluate(h => { _vv.height = innerHeight - h; _vv.dispatchEvent(new Event('resize')); }, h);
  p.shot = async n => { if (SHOTS) { await p.waitForTimeout(350); await p.screenshot({ path: path.join(SHOTS, n + '.png') }); } };
  p.reopen = async () => { await p.waitForTimeout(150); await p.reload(); await p.waitForSelector('#liq'); };
  return p;
}
const names = (d, ym = '2027-01') => d['month:' + ym].txns.map(t => t.m);

const tests = {
  async 'opens on Stats with the stored ledger and changes nothing by itself'() {
    const p = await open(), d = await p.saved();
    assert.equal(await p.getAttribute('[aria-current=page]', 'data-tab'), 'stats');
    assert.deepEqual(d.settings, F.settings);
    Object.keys(F.months).forEach(k => assert.deepEqual(d['month:' + k], F.months[k]));
    assert.equal(d.inbox.pending.length, 3);
    assert(await p.isDisabled('#undo'));
  },
  async 'filters are always in view and search starts hidden'() {
    const p = await open(); await p.tab('ledger');
    assert.equal(await p.locator('#l-body .chips').count(), 2);
    assert.equal(await p.locator('#l-q').count(), 0);
    await p.click('[data-act=find-open]');
    assert.equal(await p.evaluate(() => document.activeElement.id), 'l-q');
    await p.fill('#l-q', 'noodle'); assert.match(await p.text('#l-body .summary'), /Found 3/);
    assert.equal(await p.locator('#l-body .chips').count(), 2);
    await p.fill('#l-q', '>100'); await p.click('[data-act=filter-acc][data-id=visa]'); assert.match(await p.text('#l-body .summary'), /Found 1/);
    await p.fill('#l-q', '14 jan'); assert.match(await p.text('#l-body'), /Corner Cafe/);
    await p.click('[data-act=find-close]');
    assert.equal(await p.locator('#l-q').count(), 0);
    assert.match(await p.text('#l-body .chip.on >> nth=0'), /Everyday Visa/);
  },
  async 'Special Spending in Stats opens straight to the entries, and its budget stays in Budget'() {
    const p = await open(), entries = () => p.locator('#sheet .tx').evaluateAll(e => e.filter(x => x.offsetParent).length);
    await p.click('.spb-go'); assert.equal(await entries(), 3); assert.equal(await p.locator('#sheet .in').count(), 0);
    await p.click('#sheet [data-act=close-sheet]'); await p.click('.spf[data-scope=year]'); assert.equal(await entries(), 3);
    await p.click('#sheet [data-act=close-sheet]'); await p.tab('budget');
    assert.equal(await p.inputValue('#spb-2027'), '2400'); assert.match(await p.text('#view'), /Lisbon trip/);
  },
  async 'type and date come first, and a transfer can be swapped and saved'() {
    const p = await open(); await p.click('#fab');
    const y = s => p.evaluate(q => Math.round(document.querySelector(q).getBoundingClientRect().top - document.querySelector('#sheet').getBoundingClientRect().top), s);
    const at = await y('#f-kind'); assert(at < await y('#f-amt')); assert(await y('#f-date') < await y('#f-amt'));
    await p.amt(20); await p.waitForTimeout(400); const onScreen = await p.evaluate(() => document.querySelector('#f-kind').getBoundingClientRect().top);
    await p.selectOption('#f-kind', 'xfer'); assert.equal(await y('#f-kind'), at);
    assert(Math.abs(await p.evaluate(() => document.querySelector('#f-kind').getBoundingClientRect().top) - onScreen) <= 2);
    const from = await p.inputValue('#f-acc'), to = await p.inputValue('#f-to'); assert.notEqual(from, to);
    await p.click('#q-swap'); assert.equal(await p.inputValue('#f-acc'), to); assert.equal(await p.inputValue('#f-to'), from);
    await p.fill('#f-m', 'Test top up'); await p.click('[data-act=save-tx]');
    const x = (await p.saved())['month:2027-01'].txns.find(t => t.m === 'Test top up'); assert.deepEqual([x.type, x.amt, x.acc, x.to], ['xfer', 20, to, from]);
  },
  async 'adding starts on the merchant, then Next or a suggestion moves to the amount'() {
    for (const [w, h] of [[402, 812], [360, 640]]) {
      const p = await open({ w, h }); await p.click('#fab'); await p.waitForTimeout(400); await p.shot('add-' + w);
      const mid = s => p.evaluate(q => { const b = document.querySelector(q).getBoundingClientRect(); return b.top + b.height / 2; }, s);
      assert(await mid('#f-date') < await mid('#f-m')); assert(await mid('#f-m') < await mid('#f-amt')); assert(await mid('#f-amt') < await mid('#f-cat'));
      const at = () => p.evaluate(() => document.activeElement.id); assert.equal(await at(), 'f-m'); await p.keyboard.type('Test shop'); await p.keyboard.press('Enter');
      assert.equal(await at(), 'f-amt'); await p.keyboard.type('7'); assert.equal(await p.inputValue('#f-amt'), '7'); assert.equal(await p.inputValue('#f-m'), 'Test shop');
      await p.click('#sheet [data-act=close-sheet]'); await p.click('#fab'); await p.click('#f-sugg .chip'); assert.equal(await at(), 'f-amt'); assert.notEqual(await p.inputValue('#f-m'), '');
      assert.deepEqual(await p.$eval('#f-date', e => { const s = getComputedStyle(e); return [s.display, s.alignItems]; }), ['flex', 'center']);
    }
  },
  async 'dates can be removed from a Special Spending category, and undone'() {
    const p = await open(), cat = async () => (await p.saved()).settings.categories.find(c => c.id === 'trip'), was = await cat(); assert(was.from && was.to);
    await p.tab('budget'); await p.click('[data-act=sp-edit][data-id=trip]'); await p.waitForTimeout(300); await p.shot('trip-dates'); await p.click('#sc-clear');
    assert.equal(await p.inputValue('#sc-from') + await p.inputValue('#sc-to'), ''); assert(await p.isHidden('#sc-clear')); assert.deepEqual(await cat(), was);
    await p.click('[data-act=sc-save]'); await p.waitForTimeout(50); const { from, to, ...rest } = was; assert.deepEqual(await cat(), rest);
    assert.deepEqual((await p.saved())['month:2027-01'], F.months['2027-01']);
    await p.click('[data-act=sp-edit][data-id=trip]'); assert(await p.isHidden('#sc-clear')); await p.click('#sheet [data-act=sc-save]');
    await p.click('#undo'); await p.waitForTimeout(50); if (!(await cat()).from) { await p.click('#undo'); await p.waitForTimeout(50); } assert.deepEqual(await cat(), was);
  },
  async 'the Special Spending bar follows its status, also when over budget'() {
    for (const [budget, k] of [[2400, 'warn'], [300, 'bad'], [90000, 'good']]) {
      const data = JSON.parse(JSON.stringify(F)); data.settings.spBudgets = { 2027: budget };
      const p = await open({ data }); assert.deepEqual(await p.$$eval('#special .track .fill', e => e.map(x => x.className)), ['fill ' + k]);
      if (k === 'bad') { await p.evaluate(() => document.querySelector('#special').scrollIntoView({ block: 'center' })); await p.shot('special-over'); }
    }
  },
  async 'the six-month chart shows one figure a month and a budget mark on each bar'() {
    const data = JSON.parse(JSON.stringify(F)), tx = F.months['2027-01'].txns.find(t => t.cat === 'food');
    [1500, 1390, 1465, 1700, 900].forEach((amt, i) => { const ym = '2026-' + String(8 + i).padStart(2, '0'); data.months[ym] = { month: ym, txns: [{ ...tx, id: 'm' + i, d: ym + '-03', m: 'Test food', amt }] }; });
    const p = await open({ data }); await p.click('#days summary'); await p.evaluate(() => document.querySelector('.trend').scrollIntoView({ block: 'center' })); await p.shot('six-months');
    assert.deepEqual((await p.$$eval('.trend-labs b', e => e.map(b => b.textContent))).slice(0, 5), ['1,500', '1,390', '1,465', '1,700', '900']);
    assert.equal(await p.$$eval('.trend .tb-bud', e => e.length), 6); assert.equal(await p.innerText('.trend'), '');
    assert(await p.$$eval('.trend-labs span', e => e.every(x => x.scrollWidth <= x.clientWidth + 1)));
  },
  async 'dates in next year fit beside Special Spending entries'() {
    const data = JSON.parse(JSON.stringify(F)), trip = data.settings.categories.find(c => c.id === 'trip'); trip.from = '2028-01-01'; trip.to = '2028-01-29';
    data.months['2028-01'] = { month: '2028-01', txns: ['2028-01-01', '2028-01-28'].map((d, i) => ({ ...F.months['2027-01'].txns.find(t => t.cat === 'trip'), id: 'next' + i, d, m: 'Test tour ' + i })) };
    const p = await open({ data }); for (let i = 0; i < 12; i++) await p.click('[data-act=month][data-k="1"]');
    await p.click('.spf[data-scope=month]'); await p.shot('special-next-year');
    assert.deepEqual(await p.$$eval('.sp-d', e => e.map(x => x.textContent)), ['28Jan', '1Jan']);
    assert(await p.$$eval('.sp-d', e => e.every(x => x.scrollWidth <= x.clientWidth && x.scrollHeight <= x.clientHeight)));
    assert.match(await p.text('.sp-sub'), /^1 – 29 Jan 2028/);
  },
  async 'the amount uses the phone\'s number keypad, and the category and card are lists'() {
    for (const dark of [0, 1]) {
      const p = await open({ dark }), btn = () => p.text('#sheet [data-act=save-tx]'), n = dark ? 'dark' : 'light'; await p.click('#fab');
      assert.equal(await p.getAttribute('#f-amt', 'inputmode'), 'decimal'); assert.equal(await p.locator('#sheet [data-k]:not([data-act=sugg]), #sheet [data-op]').count(), 0);
      await p.amt('12.5'); assert.equal(await btn(), 'Add S$12.50'); await p.amt('12,5'); assert.equal(await btn(), 'Add S$12.50'); await p.amt('1,250'); assert.equal(await btn(), 'Add S$1,250.00');
      await p.amt('12+8'); assert.equal(await btn(), 'Add'); await p.click('[data-act=save-tx]'); assert.match(await p.text('#toast'), /^Enter an amount/); await p.amt('12.5');
      const opts = id => p.locator(id + ' option').evaluateAll(o => o.map(x => x.value)), of = t => F.settings.categories.filter(c => c.type === t).map(c => c.id);
      assert.deepEqual(await opts('#f-cat'), of('exp')); assert.deepEqual(await opts('#f-acc'), F.settings.accounts.map(a => a.id));
      const [c, a] = [await p.locator('#f-cat').boundingBox(), await p.locator('#f-acc').boundingBox()]; assert.equal(c.y, a.y); assert(c.x + c.width <= a.x);
      await p.fill('#f-m', 'Test Lamp'); await p.selectOption('#f-cat', 'shopping'); const card = F.settings.accounts[1].id; await p.selectOption('#f-acc', card); await p.shot('lists-' + n);
      await p.selectOption('#f-kind', 'xfer'); assert(await p.isHidden('#f-cat')); assert(await p.isVisible('#f-acc')); await p.shot('lists-transfer-' + n);
      await p.selectOption('#f-kind', 'back'); assert(await p.isVisible('#f-acc')); await p.shot('lists-payback-' + n);
      await p.selectOption('#f-kind', 'inc'); assert.deepEqual(await opts('#f-cat'), of('inc')); await p.selectOption('#f-kind', 'exp'); await p.selectOption('#f-cat', 'shopping');
      await p.click('[data-act=save-tx]'); const t = (await p.saved())['month:2027-01'].txns.find(x => x.m === 'Test Lamp'); assert.deepEqual([t.cat, t.acc, t.amt, t.type], ['shopping', card, 12.5, 'exp']);
      await p.reopen(); await p.tab('ledger'); await p.click(`[data-act=edit-tx][data-id="${t.id}"]`); assert.equal(await p.inputValue('#f-cat'), 'shopping'); assert.equal(await p.inputValue('#f-acc'), card); await p.shot('lists-edit-' + n);
      const other = F.settings.accounts[0].id; await p.selectOption('#f-cat', 'food'); await p.selectOption('#f-acc', other); await p.click('[data-act=save-tx]'); const e = (await p.saved())['month:2027-01'].txns.find(x => x.id === t.id); assert.deepEqual([e.cat, e.acc, e.amt], ['food', other, 12.5]);
    }
  },
  async 'the entry sheet stays above the phone\'s keyboard, and holds still while a list is open'() {
    for (const [w, h, kb, dark] of [[390, 844, 336, 0], [390, 844, 336, 1], [360, 640, 260, 0]]) {
      const p = await open({ w, h, dark, keyboard: true }), box = q => p.locator(q).boundingBox(), top = h - kb, n = w + (dark ? '-dark' : '');
      const seen = async q => { await p.waitForTimeout(50); const b = await box(q), s = await box('#sheet'), a = await box('#sheet .sheet-actions'); assert(b.y >= s.y && b.y + b.height <= a.y + 1, q + ' is covered'); const go = await box('[data-act=save-tx]'); assert(go.y + go.height <= top, 'the button is covered'); assert(s.y >= 0); };
      await p.click('#fab'); await p.keyboardUp(kb); await seen('#f-m'); await p.shot('kb-merchant-' + n);
      await p.click('#f-sugg .chip'); await seen('#f-amt'); await p.keyboard.type('8.40'); await seen('#f-amt'); await p.shot('kb-amount-' + n);
      const was = (await box('#f-cat')).y; await p.focus('#f-cat'); await p.keyboardUp(0); assert.equal((await box('#f-cat')).y, was); await p.shot('kb-list-' + n);
      await p.selectOption('#f-cat', 'shopping'); await p.waitForTimeout(50); const s = await box('[data-act=save-tx]'); assert(s.y + s.height > top && s.y + s.height <= h); await p.shot('kb-picked-' + n);
      await p.click('#sheet [data-act=close-sheet]'); await p.click('#fab'); assert.equal(await p.evaluate(() => document.querySelector('#sheet').style.getPropertyValue('--kb')), '');
    }
  },
  async 'a future entry that is already paid takes one row, keeps the category and card in view and saves the paid day'() {
    for (const [w, h] of [[393, 852], [360, 640]]) {
      const p = await open({ w, h }), low = () => p.evaluate(() => document.querySelector('#q-pick').getBoundingClientRect().bottom - document.querySelector('#sheet .sheet-actions').getBoundingClientRect().top); await p.click('#fab'); assert(await p.isHidden('#f-paid-w'));
      await p.fill('#f-m', 'Test Plan'); await p.amt(90); await p.fill('#f-date', '2027-02-01'); assert(await p.isHidden('#f-paid-d')); assert.match(await p.text('#q-after'), /^Counts in\s+February$/);
      await p.check('#f-paid'); await p.waitForTimeout(60); assert(await low() <= 1, 'card hidden by ' + await low()); assert.equal((await p.locator('#f-paid-w').boundingBox()).height, 46); assert.equal(await p.inputValue('#f-paid-d'), '2027-01-14'); assert.match(await p.text('#f-paid-w'), /^Already paid on$/); await p.shot('quick-paid-' + w);
      assert.deepEqual(await p.evaluate(() => { const r = q => document.querySelector(q).getBoundingClientRect(), m = r('#f-m'), a = r('#f-amt'), c = r('#q-pick'); return [a.top - m.bottom, c.top - a.bottom]; }), [8, 8]);
      await p.click('[data-act=save-tx]'); const t = (await p.saved())['month:2027-02'].txns.find(x => x.m === 'Test Plan'); assert.equal(t.paid, '2027-01-14'); assert.equal(t.d, '2027-02-01');
    }
  },
  async 'adding is saved, and undo and redo are saved too'() {
    const p = await open(); await p.click('#fab'); await p.amt('14.5'); assert.match(await p.text('#q-after'), /Leaves S\$\d+\s+for today|over today/);
    await p.fill('#f-m', 'Test Bakery'); await p.selectOption('#f-cat', 'food'); await p.click('[data-act=save-tx]'); await p.waitForTimeout(50);
    assert.match(await p.text('#toast'), /Added Test Bakery/);
    let d = await p.saved(); assert.equal(d['month:2027-01'].txns.find(t => t.m === 'Test Bakery').amt, 14.5);
    await p.click('#undo'); d = await p.saved(); assert(!names(d).includes('Test Bakery')); assert.deepEqual(d['month:2027-01'], F.months['2027-01']);
    await p.click('#toast button'); assert(names(await p.saved()).includes('Test Bakery'));
    await p.click('#undo'); await p.reopen(); assert(!names(await p.saved()).includes('Test Bakery')); assert(await p.isDisabled('#undo'));
  },
  async 'the savings slider resets, and nothing below it moves or disappears'() {
    const p = await open(), all = () => p.text('#savings'), at = () => p.evaluate(() => document.querySelector('#savings .sv-split').getBoundingClientRect().top + scrollY), before = await all(), y = await at();
    assert(await p.isHidden('#wi-x')); await p.fill('#wi-r', '70');
    assert.match(await all(), /S\$70 a day Reset/); assert.match(await all(), /short of target/); assert.equal(await at(), y); await p.shot('slider');
    await p.click('#wi-x'); assert.equal(await all(), before); assert.equal(await at(), y); assert(await p.isHidden('#wi-x'));
  },
  async 'Balances are in whole dollars, and each card keeps its cents'() {
    const months = JSON.parse(JSON.stringify(F.months)); months['2026-11'].txns.push({ id: 'b1', d: '2026-11-01', type: 'adj', acc: 'bank', bal: 5000.25, amt: 0, cat: '', m: '', t: 1 }, { id: 'b2', d: '2026-11-01', type: 'adj', acc: 'visa', bal: -300.4, amt: 0, cat: '', m: '', t: 1 });
    const p = await open({ data: { ...F, months } }); await p.tab('cards'); await p.click('[data-act=nw-toggle]');
    const t = await p.text('.sec:has(.bal-sum)'); assert.match(t, /In your accounts S\$[\d,]+ /); assert(!/\d\.\d\d/.test(t), t); assert.match(await p.text('.card-tile >> nth=0'), /\d\.\d\d/);
  },
  async 'text on every kind of card is easy to read, light and dark'() {
    const cards = ['credit', 'debit', 'wallet', 'cash'].map((type, i) => ({ id: 'k' + i, name: type + ' one', kind: type, last4: '000' + i })), months = JSON.parse(JSON.stringify(F.months));
    cards.forEach((c, i) => i < 3 && months['2026-12'].txns.push({ id: 'k' + i, d: i ? '2026-12-01' : '2026-12-31', type: 'adj', acc: c.id, bal: i === 1 ? -40 : 40, amt: 0, cat: '', m: '', t: 1 }));
    for (const dark of [0, 1]) {
      const p = await open({ dark, data: { ...F, months, settings: { ...F.settings, accounts: cards } } }); await p.tab('cards'); await p.click('[data-act=bal-ok]'); await p.waitForSelector('.ct-done'); await p.waitForTimeout(400); await p.shot('cards-' + (dark ? 'dark' : 'light'));
      const seen = await p.evaluate(() => {
        const rgb = s => (s.match(/[\d.]+/g) || []).map(Number), over = (a, b) => { const k = a[3] ?? 1; return [0, 1, 2].map(i => a[i] * k + b[i] * (1 - k)); };
        const lum = c => { const v = c.map(x => (x /= 255) <= .04045 ? x / 12.92 : ((x + .055) / 1.055) ** 2.4); return .2126 * v[0] + .7152 * v[1] + .0722 * v[2]; };
        return [...document.querySelectorAll('.card-tile')].map(k => { const base = rgb(getComputedStyle(k).backgroundColor);
          return { bg: base.join(), low: [...k.querySelectorAll('.ct-name,.ct-l4,.ct-amt,.ct-meta,.btn')].map(e => { const s = getComputedStyle(e), bg = over(rgb(s.backgroundColor), base), a = lum(over(rgb(s.color), bg)), b = lum(bg); return [e.textContent, (Math.max(a, b) + .05) / (Math.min(a, b) + .05)]; }).filter(x => x[1] < 4.5) }; });
      });
      assert.equal(new Set(seen.map(x => x.bg)).size, 4); seen.forEach(x => assert.deepEqual(x.low, []));
    }
  },
  async 'deleting can be undone, in the right month'() {
    const p = await open(); await p.tab('ledger'); await p.click('[data-act=find-open]'); await p.fill('#l-q', 'paper'); await p.click('.tx'); await p.click('#sheet [data-act=del-tx]'); await p.waitForTimeout(50);
    assert.deepEqual(names(await p.saved(), '2026-12'), ['Noodle Bar', 'Salary']); assert.match(await p.text('#toast'), /Deleted Paper Shop/);
    await p.click('#toast button'); assert.deepEqual((await p.saved())['month:2026-12'], F.months['2026-12']);
  },
  async 'budgets, the change against the last one, and undo'() {
    const p = await open(); await p.tab('budget'); const inc = await p.text('.bg-sum'); assert.match(inc, /S\$1,430.*S\$2,570/);
    await p.fill('#b-food', '700'); await p.press('#b-food', 'Tab'); await p.waitForTimeout(50);
    assert.match(await p.text('.bg-sum'), /S\$1,530.*S\$2,470/); assert.match(await p.text('#toast'), /Food & Drinks budget changed/);
    let d = await p.saved(); assert.equal(d.settings.categories[0].budget, 700);
    await p.fill('#spb-2027', '3000'); await p.press('#spb-2027', 'Tab'); await p.waitForTimeout(50); assert.equal((await p.saved()).settings.spBudgets[2027], 3000);
    await p.click('#undo'); await p.click('#undo'); d = await p.saved(); assert.deepEqual(d.settings, F.settings);
  },
  async 'a new budget shows the change in dollars and percent, with projected savings'() {
    const p = await open(); await p.tab('budget'); await p.click('text=New budget'); await p.click('#sheet .btn.primary'); await p.waitForTimeout(50);
    await p.fill('#b-food', '660'); await p.waitForTimeout(50);
    const t = await p.text('.bg-sum'); assert.match(t, /\+S\$60 \(\+4%\)/); assert.match(t, /−S\$60 \(−2%?\.?\d*%?\)/); assert.match(await p.text('#bd-food'), /\+S\$60 \(\+10%\)/);
    await p.shot('new-budget');
  },
  async 'approving emails all at once, and undoing it'() {
    const p = await open(); await p.click('[data-act=ib-review]'); assert.equal(await p.locator('.rv.line').count(), 3);
    await p.locator('.ln-c.unsure').first().selectOption('shopping'); await p.waitForTimeout(50);
    await p.click('[data-act=imp-approve]'); await p.waitForTimeout(100);
    let d = await p.saved(); assert.equal(d['month:2027-01'].txns.length, F.months['2027-01'].txns.length + 3); assert.equal(d.inbox.pending.length, 0);
    await p.click('#undo'); d = await p.saved(); assert.deepEqual(d['month:2027-01'], F.months['2027-01']); assert.equal(d.inbox.pending.length, 3);
    assert.equal(await p.locator('.rv.line').count(), 3); await p.shot('undone-review');
    await p.reopen(); assert.match(await p.text('#banner'), /3 payments to check/);
  },
  async 'adding during a trip uses the usual category, and choosing Special Spending picks the trip'() {
    for (const dark of [0, 1]) {
      const p = await open({ dark, now: '2027-01-06T12:00:00+08:00' }), at = async () => [await p.inputValue('#f-kind'), await p.inputValue('#f-cat')], pick = async m => { await p.fill('#f-m', m); await p.click('#f-sugg .chip'); }, n = dark ? 'dark' : 'light';
      await p.click('#fab'); assert.deepEqual(await at(), ['exp', 'food']);
      await pick('Paper Shop'); assert.deepEqual(await at(), ['exp', 'shopping']); await p.shot(`trip-add-expense-${n}`);
      await pick('Tram tickets'); assert.equal((await at())[0], 'exp');
      await p.selectOption('#f-kind', 'sp'); assert.deepEqual(await at(), ['sp', 'trip']); await p.shot(`trip-add-special-${n}`);
      await pick('Paper Shop'); assert.deepEqual(await at(), ['sp', 'trip']);
      await p.amt(9); await p.click('[data-act=save-tx]'); let t = (await p.saved())['month:2027-01'].txns.find(x => x.m === 'Paper Shop'); assert.deepEqual([t.cat, t.amt, t.d], ['trip', 9, '2027-01-06']);
      await p.reopen(); await p.click('#fab'); await pick('Paper Shop'); assert.deepEqual(await at(), ['exp', 'shopping']);
      await p.fill('#f-date', '2027-01-07'); await p.dispatchEvent('#f-date', 'change'); assert.deepEqual(await at(), ['exp', 'shopping']);
    }
  },
  async 'Special Spending follows a date into a trip, unless you picked the category'() {
    const data = JSON.parse(JSON.stringify(F)); data.settings.categories.find(c => c.id === 'trip').to = '2027-01-08';
    data.settings.categories.splice(8, 0, { id: 'trip2', name: 'Oslo trip', type: 'sp', budget: null, from: '2027-02-01', to: '2027-02-05' });
    const p = await open({ data }), cat = () => p.inputValue('#f-cat'), date = async d => { await p.fill('#f-date', d); await p.dispatchEvent('#f-date', 'change'); };
    await p.click('#fab'); await p.selectOption('#f-kind', 'sp'); await date('2027-02-02'); assert.equal(await cat(), 'trip2'); await date('2027-01-06'); assert.equal(await cat(), 'trip');
    await p.selectOption('#f-cat', 'special'); await date('2027-02-02'); assert.equal(await cat(), 'special');
  },
  async 'emails dated in a trip keep the usual category, and choosing Special Spending picks the trip'() {
    for (const dark of [0, 1]) {
      const data = JSON.parse(JSON.stringify(F)); data.inbox.pending.forEach(m => { m.date = '2027-01-06'; }); const key = await (await open()).evaluate(() => SnapParse.normKey('CORNER CAFE')), green = await (await open()).evaluate(() => SnapParse.normKey('GREEN GROCER'));
      data.settings.rules = { [key]: { c: 'food', m: 'Corner Cafe' }, [green]: { c: 'trip', m: 'Green Grocer' } };
      const p = await open({ data, dark }); await p.click('[data-act=ib-review]');
      const row = m => p.locator('.rv', { has: p.locator(`[aria-label="Include ${m}"]`) }), val = m => row(m).locator('.ln-c').inputValue();
      assert.equal(await val('Corner Cafe'), 'food'); assert(!/Lisbon/.test(await p.text('#rv-list'))); assert.equal(await p.locator('.ln-c.unsure').count(), 2); await p.shot('trip-review-' + (dark ? 'dark' : 'light'));
      const i = await row('Corner Cafe').getAttribute('data-i'), f = k => p.locator(`.rv[data-i="${i}"] [data-f=${k}]`);
      await p.click(`[data-act=rv-open][data-i="${i}"]`); await f('kind').selectOption('sp'); assert.equal(await f('cat').inputValue(), 'trip'); await p.shot('trip-review-open-' + (dark ? 'dark' : 'light'));
      await p.click('[data-act=imp-approve]'); await p.waitForTimeout(100); const d = await p.saved(), got = d['month:2027-01'].txns.filter(t => t.src === 'email').map(t => t.cat);
      assert.equal(got.filter(c => c === 'trip').length, 1); assert.equal(got.length, 3); assert.equal(d.settings.rules[key].c, 'food');
    }
  },
  async 'discarding emails can be undone'() {
    const p = await open(); await p.click('[data-act=ib-review]'); await p.click('[data-act=imp-reset]'); await p.waitForTimeout(50);
    assert.equal((await p.saved()).inbox.pending.length, 0); assert.match(await p.text('#toast'), /won't come in again/);
    await p.click('#toast button'); assert.equal((await p.saved()).inbox.pending.length, 3);
  },
  async 'undoing something else leaves an open review alone'() {
    const p = await open(); await p.tab('cards'); await p.click('[data-tab=budget]'); await p.fill('#b-food', '610'); await p.press('#b-food', 'Tab'); await p.waitForTimeout(50);
    await p.tab('stats'); await p.click('[data-act=ib-review]'); await p.waitForTimeout(50); await p.click('#undo');
    assert.equal(await p.locator('.rv.line').count(), 3); assert.equal((await p.saved()).settings.categories[0].budget, 600);
  },
  async 'the week wrap shows how it went, then the month so far, and goes once seen'() {
    const p = await open({ data: F.full }); await p.waitForTimeout(100);
    assert.deepEqual(await p.locator('.wr-card [data-wr]').evaluateAll(l => l.map(b => b.dataset.wr)), ['week', 'month', 'year']);
    await p.click('.wr-card [data-wr=week]');
    // 7 days at 1,250 / 31 is 282.26, and only Sunday had spending: 61.30.
    const a = await p.text('.wr-in'); assert.match(a, /^4 Jan to 10 Jan S\$221 under Sunday went over, and your other six days covered it\./); assert.match(a, /\+21 Sun/); assert.match(a, /Your week ahead S\$282 for the week S\$40 a day$/);
    await p.click('[data-wr=next]');
    // By the 10th: usually 5 months at 320 and one at 370, and a budget of 403.23.
    const b = await p.text('.wr-in'); assert.match(b, /^Daily spending, January so far S\$61 spent S\$267 less than you usually have by the 10th, and S\$342 under your budget so far\./); // Bills are at 40 of 180.
    assert.match(b, /Over on monthly budgets None so far S\$0 Projected savings S\$342 above your S\$2,570 target S\$2,912 Up S\$221 from last week Done$/); await p.shot('wrap-week');
    await p.click('[data-wr=done]'); assert.equal(await p.locator('.wr').count(), 0); assert.equal(await p.locator('.wr-card [data-wr=week]').count(), 0);
    assert.deepEqual((await p.saved()).settings.wraps, { week: '2027-01-04' }); assert(await p.isDisabled('#undo'));
    await p.reopen(); assert.equal(await p.locator('.wr-card [data-wr=week]').count(), 0); assert.equal(await p.locator('.wr-card [data-wr=month]').count(), 1);
  },
  async 'the week wrap shows the monthly budgets already over, and how projected savings changed'() {
    // Thursday 31 December, with 120 of taxis on a monthly budget of 60 in the week before. Daily budgets are 1,250 / 31 a day.
    const data = JSON.parse(JSON.stringify(F.full)), T = data.months['2026-12'].txns; delete data.months['2027-01']; data.settings.categories.push({ id: 'taxi', name: 'Taxi', type: 'exp', budget: 60, freq: 'monthly' });
    [21, 22, 23].forEach(d => T.push(Object.assign({}, T[0], { id: 'x' + d, d: '2026-12-' + d, cat: 'taxi', amt: 40, type: 'exp' })));
    const p = await open({ data, now: '2026-12-31T12:00:00+08:00' }); await p.click('.wr-card [data-wr=week]');
    const a = await p.text('.wr-in'); assert.match(a, /^21 Dec to 27 Dec S\$\d+ under Thursday went over/); assert.match(a, /Your week ahead S\$282 for the week\. January’s budget starts Friday S\$40 a day$/);
    // Only Thursday is red, and every other day green.
    assert.deepEqual(await p.locator('.wr-days .st').evaluateAll(l => l.map(e => e.classList.contains('ov'))), [false, false, false, true, false, false, false]); assert.equal(new Set(await p.locator('.wr-days .st').evaluateAll(l => l.map(e => getComputedStyle(e).backgroundColor))).size, 2); await p.shot('wrap-week-days');
    // In the week: 282 less 60 of groceries, and taxis 60 over. In the month: 1,089 less 890, and the same 60.
    await p.click('[data-wr=next]'); assert.match(await p.text('.wr-in'), /Over on monthly budgets Taxi S\$60 S\$60 Projected savings S\$139 above your S\$2,510 target S\$2,649 Up S\$162 from last week Done$/); await p.shot('wrap-week-bridge');
  },
  async 'the week ahead is what Monday morning allowed, whichever day the wrap is opened'() {
    // Food at 10 on weekdays and 20 from Friday, and 650 / 31 a day for the rest. A big Tuesday changes nothing.
    const data = JSON.parse(JSON.stringify(F.full)), T = data.months['2026-12'].txns; delete data.months['2027-01']; data.settings.allow = { cat: 'food', wd: 10, we: 20, from: 5 };
    for (const now of ['2026-12-28T08:00:00+08:00', '2026-12-31T12:00:00+08:00', '2027-01-02T12:00:00+08:00']) {
      if (now > '2026-12-29' && !T.some(t => t.id === 'big')) T.push(Object.assign({}, T[0], { id: 'big', d: '2026-12-29', cat: 'groceries', amt: 500, type: 'exp' }));
      const p = await open({ data, now }); await p.click('.wr-card [data-wr=week]'); assert.match(await p.text('.wr-in'), /Your week ahead S\$247 for the week\. January’s budget starts Friday S\$31 a weekday S\$41 a weekend day$/);
    }
  },
  async 'today\'s panel says left while there is some, and over beside the amount once it is used up'() {
    // Daily budgets are 1,250 / 31, so 40 a day. The ledger has 6.50 of food today, then 60 more.
    const p = await open(); assert.match(await p.getAttribute('#liq', 'aria-label'), /^S\$\d+ left today, of S\$\d+ allowance, S\$7 spent$/); assert.match(await p.locator('#liq').textContent(), /^Left today/);
    const data = JSON.parse(JSON.stringify(F)), T = data.months['2027-01'].txns; T.push(Object.assign({}, T.find(t => t.d === '2027-01-14'), { id: 'more', amt: 60 }));
    const q = await open({ data }); assert.match(await q.getAttribute('#liq', 'aria-label'), /^S\$26 over today, S\$67 spent of S\$40 allowance$/); assert.match(await q.locator('#liq').textContent(), /^TodayDay 14 of 31S\$26overS\$67 spent of S\$40 allowance/); await q.shot('today-over');
  },
  async 'an ongoing month is measured against today\'s plan to its last day, and a finished one against its budget'() {
    // December: 890 on daily budgets of 1,250, 170 of 180 on bills, and 600 more shopping, so 1,660 of 1,430.
    const data = JSON.parse(JSON.stringify(F.full)), T = data.months['2026-12'].txns; delete data.months['2027-01']; T.push(Object.assign({}, T[0], { id: 'big', d: '2026-12-20', cat: 'shopping', amt: 600, type: 'exp' }));
    for (const [now, say] of [['2026-12-30', "S$280 over today's plan"], ['2026-12-31', "S$240 over today's plan"]]) { const p = await open({ data, now: now + 'T12:00:00+08:00' }); assert.equal(await p.text('.hero .bar-sub'), 'S$1,660 of S$1,430 ' + say); assert.match(await p.text('#stats, main'), now.endsWith('30') ? /Shopping S\$556 over plan/ : /Shopping S\$550 over plan/); await p.shot('stats-' + now); }
    const p = await open({ data, now: '2027-01-01T12:00:00+08:00' }); await p.click('[data-act=month][data-k="-1"]'); assert.match(await p.text('.hero'), /S\$230 over budget/);
  },
  async 'a week wrap can be opened again from its month'() {
    const p = await open({ data: F.full }); await p.click('.wr-card [data-wr=week]'); await p.click('[data-wr=next]'); await p.click('[data-wr=done]'); assert.equal(await p.locator('.hero .wr-re').count(), 0);
    await p.evaluate(() => { document.getElementById('days').open = true; }); assert.match(await p.text('.wr-wks'), /^Week wraps 4–10$/); await p.click('.wr-wks button'); const a = await p.text('.wr-in'); assert.match(a, /^4 Jan to 10 Jan S\$221 under/); assert.match(a, /Your week ahead/); await p.keyboard.press('Escape');
    // An older one has nothing about the week ahead, and last week's is still marked as seen. The first week of January has four days in December.
    await p.click('[data-act=month][data-k="-1"]');
    await p.evaluate(() => { document.getElementById('days').open = true; }); assert.match(await p.text('.wr-wks'), /^Week wraps 30–6 7–13 14–20 21–27 28–3$/); await p.shot('week-row');
    await p.click('.wr-wks button:nth-of-type(3)'); const b = await p.text('.wr-in'); assert.match(b, /^14 Dec to 20 Dec S\$/); assert.doesNotMatch(b, /week ahead/); await p.click('[data-wr=next]'); assert.match(await p.text('.wr-in'), /^Daily spending, December so far S\$.* by the 20th/); await p.click('[data-wr=done]');
    assert.deepEqual((await p.saved()).settings.wraps, { week: '2027-01-04' });
  },
  async 'closing a wrap early keeps its row, and undo never brings a seen one back'() {
    const p = await open({ data: F.full }); await p.click('.wr-card [data-wr=week]'); await p.keyboard.press('Escape'); assert.equal(await p.locator('.wr-card [data-wr=week]').count(), 1);
    await p.tab('budget'); await p.fill('#b-food', '610'); await p.press('#b-food', 'Tab'); await p.waitForTimeout(50); await p.tab('stats');
    await p.click('.wr-card [data-wr=week]'); await p.keyboard.press('ArrowRight'); await p.click('[data-wr=done]'); await p.click('#undo'); await p.waitForTimeout(50);
    const s = (await p.saved()).settings; assert.equal(s.categories[0].budget, 600); assert.equal(s.wraps.week, '2027-01-04'); assert.equal(await p.locator('.wr-card [data-wr=week]').count(), 0);
  },
  async 'the month wrap explains the month and the way to the year, and its figures add up'() {
    const p = await open({ data: F.full }); await p.click('.wr-card [data-wr=month]');
    // December: 4,000 less 1,060, against a target of 4,000 less 1,430.
    const a = await p.text('.wr-in'); assert.match(a, /December S\$2,940 Saved, S\$370 above target You spent S\$370 under budget\./); assert.match(a, /Food & Drinks, pricier 20 purchases, usually 20 S\$20 Up from S\$15/); assert.match(a, /Unused budget Food & Drinks peaked at S\$400 in 6 months, on a S\$600 budget\. Lower it S\$2,400 a year/); await p.shot('wrap-month-1');
    await p.click('[data-wr=next]');
    // The year: 11 x 3,040 + 2,940 - 1,500 saved, against 12 x 2,570 - 1,200. Special Spending went over in an earlier month, so it changes nothing here.
    const b = await p.text('.wr-in'); assert.match(b, /Saved in 2026 S\$34,880 S\$5,240 above target\./); assert.match(b, /Change from November \+S\$370 Everyday spending S\$1,060 on a S\$1,430 budget \+S\$370 under budget Special Spending S\$1,500 of S\$1,200 spent this year S\$0 no change Income S\$4,000 of S\$4,000 planned S\$0 as planned Done$/); await p.shot('wrap-month-2');
    await p.click('[data-wr=done]'); assert.equal((await p.saved()).settings.wraps.month, '2026-12');
  },
  async 'lowering an unused budget from the month wrap starts next month, and one undo takes it back'() {
    const p = await open({ data: F.full }); await p.click('.wr-card [data-wr=month]'); await p.click('[data-wr=trim]');
    assert.match(await p.text('#sheet'), /Food & Drinks goes from S\$600 to S\$400 a month/); assert.equal(await p.inputValue('#pl-m') + await p.inputValue('#pl-y'), '022027'); assert.equal((await p.saved()).settings.plans, undefined); await p.shot('wrap-lower');
    await p.click('[data-act=plan-save]'); await p.waitForTimeout(50); const s = (await p.saved()).settings;
    assert.equal(s.plans.length, 1); assert.equal(s.plans[0].from, '2027-02'); assert.deepEqual(s.plans[0].budgets, { food: 400, groceries: 300, transport: 150, shopping: 200, bills: 180 }); assert.equal(s.categories[0].budget, 600);
    await p.click('#undo'); await p.waitForTimeout(50); assert(!((await p.saved()).settings.plans || []).length);
  },
  async 'lowering a category with weekday and weekend amounts brings both down, also in a budget that already starts next month'() {
    const data = JSON.parse(JSON.stringify(F.full)), al = { cat: 'food', wd: 18, we: 24, from: 6 }; data.settings.allow = al; data.settings.plans = [{ from: '2027-02', budgets: { food: 600, groceries: 300, transport: 150, shopping: 200, bills: 180 }, monthly: ['bills'], income: 4000, allow: al }];
    const p = await open({ data }); await p.click('.wr-card [data-wr=month]'); await p.click('[data-wr=trim]'); assert.match(await p.text('#sheet'), /Change budget Food & Drinks goes from S\$18 to S\$\d+(\.50)? on weekdays and S\$24 to S\$\d+(\.50)? on weekends, about S\$400 a month/);
    await p.click('[data-act=plan-save]'); await p.waitForTimeout(50); const pl = (await p.saved()).settings.plans; assert.equal(pl.length, 1); assert(pl[0].allow.wd < 18 && pl[0].allow.wd > 10 && pl[0].allow.we < 24 && pl[0].allow.we > pl[0].allow.wd, JSON.stringify(pl[0].allow));
  },
  async 'the year wrap agrees with the month, draws its picture and can be opened again'() {
    const p = await open({ data: F.full }); await p.click('.wr-card [data-wr=year]'); const t = []; for (let i = 0; i < 8; i++) { t.push(await p.text('.wr-in')); await p.shot('wrap-year-' + (i + 1)); if (await p.locator('.wr.last').count()) break; await p.click('[data-wr=next]'); }
    assert.equal(t.length, 5); assert.match(t[0], /2026 S\$34,880 saved 73% of what you earned\. You hit your target in 12 of 12 months\./); assert.match(t[1], /You ended S\$5,240 above target Everyday spending came in S\$5,540 under budget, but Special Spending went S\$300 over budget\. S\$29,640 Target \+S\$5,540 Everyday −S\$300 Special S\$34,880 Saved/);
    assert.match(t[2], /Special Spending S\$1,500 spent S\$300 over your S\$1,200 budget\./); assert.match(t[3], /Projected for 2027/);
    assert(await p.evaluate(() => { const c = document.getElementById('wrP'), d = c.getContext('2d').getImageData(0, 0, c.width, c.height).data, s = new Set(); for (let i = 0; i < d.length; i += 4000) s.add(d[i] + ',' + d[i + 1] + ',' + d[i + 2]); return s.size > 3; }));
    await p.click('[data-wr=done]'); assert.equal((await p.saved()).settings.wraps.year, '2026'); assert.equal(await p.locator('.wr-card [data-wr=year]').count(), 0);
    await p.click('[data-act=month][data-k="-1"]'); await p.evaluate(() => document.querySelectorAll('details').forEach(d => { d.open = true; })); await p.click('[data-wr=year]'); assert.match(await p.text('.wr-in'), /2026 S\$34,880 saved/);
  },
  async 'the bridge from last month adds up, with every part in it'() {
    // November: 500 less income, 700 more shopping, 60 with no budget, and a 500 trip that takes Special Spending from 1,100 to 1,600 of 1,200.
    const data = JSON.parse(JSON.stringify(F.full)), T = data.months, tx = (id, d, cat, amt) => Object.assign({}, T['2026-11'].txns[0], { id, d, cat, amt }), sp = l => l.filter(t => t.cat === 'special'); delete T['2026-12']; delete T['2027-01'];
    sp(T['2026-09'].txns)[0].amt = 500; T['2026-11'].txns.find(t => t.cat === 'salary').amt = 3500; T['2026-11'].txns.push(tx('x1', '2026-11-21', 'shopping', 700), tx('x2', '2026-11-22', 'fun', 60), tx('x3', '2026-11-23', 'special', 500));
    const p = await open({ data, now: '2026-12-14T12:00:00+08:00' }); await p.click('.wr-card [data-wr=month]'); assert.match(await p.text('.wr-in'), /S\$790 below target You spent S\$230 over budget, S\$60 outside your budgets and earned S\$500 less than planned\./); await p.click('[data-wr=next]');
    // 10 x 3,040 + 2,540 - 760 - 1,600 saved, then December to budget: 2,570. November took off 290, 400 and 500.
    assert.match(await p.text('.wr-in'), /projected S\$33,150 S\$3,510 above target\. S\$30,580 saved so far\. .* Change from October −S\$1,190 Everyday spending S\$1,720 on a S\$1,430 budget, S\$60 of it unbudgeted −S\$290 over budget Special Spending S\$1,600 of S\$1,200 spent this year −S\$400 over budget Income S\$3,500 of S\$4,000 planned −S\$500 less than planned Done$/); await p.shot('wrap-bridge');
  },
  async 'the month wrap shows the biggest purchase behind each category in red, with how often and how pricey'() {
    // Taxi, a monthly budget of 60: five rides at 16 a month, nine in December, and in August five at 26. Other is five of 40 on a budget of 50, with one of 90 in December.
    const data = JSON.parse(JSON.stringify(F.full)); data.settings.categories.push({ id: 'taxi', name: 'Taxi', type: 'exp', budget: 60, freq: 'monthly' }, { id: 'other', name: 'Other', type: 'exp', budget: 50, freq: 'monthly' });
    Object.keys(data.months).filter(m => m < '2027').forEach(m => { const T = data.months[m].txns, add = (n, cat, amt) => { for (let i = 0; i < n; i++) T.push(Object.assign({}, T[0], { id: cat + m + i, d: `${m}-${10 + i}`, cat, amt, type: 'exp' })); }; add(m === '2026-12' ? 9 : 5, 'taxi', m === '2026-08' ? 26 : 16); add(5, 'other', 40); if (m === '2026-12') Object.assign(T[T.length - 1], { amt: 90, m: 'Lamp Shop' }); });
    const p = await open({ data }); await p.click('.wr-card [data-wr=month]');
    assert.match(await p.text('.wr-in'), /Biggest purchase where you went over Other Lamp Shop, 14 Dec\. One of 5 S\$90 Taxi [^,]+, 10 Dec\. One of 9 rides, usually 5 S\$16$/); await p.shot('wrap-over'); await p.keyboard.press('Escape');
    for (let i = 0; i < 2; i++) await p.click('[data-act=month][data-k="-1"]'); await p.click('.wr-re'); assert.match(await p.text('.wr-in'), /Biggest purchase where you went over Other [^,]+, 10 Nov\. One of 5 S\$40/); await p.keyboard.press('Escape');
    for (let i = 0; i < 3; i++) await p.click('[data-act=month][data-k="-1"]'); await p.click('.wr-re'); assert.match(await p.text('.wr-in'), /Taxi [^,]+, 10 Aug\. One of 5 rides, averaging S\$26, usually S\$16 S\$26/);
  },
  async 'the month bar on Stats is one plain colour up to what is spent, also when the month is heading over budget'() {
    const over = JSON.parse(JSON.stringify(F.full)), T = over.months['2027-01'].txns; T.push(Object.assign({}, T.find(t => t.type === 'exp'), { id: 'big1', m: 'Test Lamp', d: '2027-01-05', amt: 500 }));
    for (const data of [F.full, over]) for (const dark of [false, true]) {
      const p = await open({ data, dark }), [v, b] = (await p.text('.hero .bar-sub')).replace(/,/g, '').match(/\d+/g).map(Number); assert(v < b, v + ' of ' + b);
      const fills = await p.locator('.hero .hbar .fill').evaluateAll(l => l.map(e => [parseFloat(e.style.width), getComputedStyle(e).backgroundImage])); assert.equal(fills.length, 1); assert(Math.abs(fills[0][0] - v / b * 100) < 0.2, fills[0][0] + ' ' + v / b); assert.equal(fills[0][1], 'none');
      assert.deepEqual(await p.locator('.hero .hbar-lab').allInnerTexts(), ['Today']); await p.shot('stats-bar-' + (data === over ? 'over-' : '') + (dark ? 'dark' : 'light'));
    }
  },
  async 'this month is striped as projected in savings by month, both parts of it, and past months are solid'() {
    const data = JSON.parse(JSON.stringify(F.full)), T = data.months['2027-01'].txns; T.push(Object.assign({}, T.find(t => t.type === 'exp'), { id: 'sp1', cat: 'special', amt: 400 }));
    const p = await open({ data }); await p.evaluate(() => document.querySelectorAll('details').forEach(d => { d.open = true; }));
    const bars = await p.locator('.sv-row').evaluateAll(l => l.map(r => ['.save-fill', '.save-sp'].map(q => r.querySelector(q)).filter(Boolean).map(e => getComputedStyle(e).backgroundImage.includes('repeating'))));
    assert.deepEqual(bars.pop(), [true, true]); assert(bars.length >= 5 && bars.every(b => b.every(x => !x)), JSON.stringify(bars)); await p.locator('.sv-chart').scrollIntoViewIfNeeded(); await p.shot('stats-savings');
  },
  async 'looking back at a month, the year stops there'() {
    const p = await open({ data: F.full }), open1 = () => p.evaluate(() => document.querySelectorAll('details').forEach(d => { d.open = true; }));
    for (let i = 0; i < 5; i++) await p.click('[data-act=month][data-k="-1"]'); await open1();
    // To August: 8 x 3,040, and 600 of the year's 1,500 on Special Spending.
    assert.match(await p.text('.sv-year'), /^2026 to August Gross savings S\$24,320(\.00)? Special Spending −S\$600(\.00)? Net savings S\$23,720(\.00)?( |$)/); assert.match(await p.text('#special'), /Within budget .*2026 to August S\$600.* Budget S\$1,200(\.00)? S\$600(\.00)? left/); await p.shot('stats-back');
    await p.click('.spf[data-scope=year]'); assert.match(await p.text('#sheet'), /S\$600 in 2026 up to August\./); await p.keyboard.press('Escape'); await p.waitForTimeout(250);
    for (let i = 0; i < 4; i++) await p.click('[data-act=month][data-k="1"]'); await open1(); assert.match(await p.text('.sv-year'), /^2026 Gross savings S\$36,380/); assert.match(await p.text('#special'), /Over budget .*2026 S\$1,500.* S\$300(\.00)? over budget/);
  },
  async 'a stamp opens a past month, part-way to the year end'() {
    const p = await open({ data: F.full }); for (let i = 0; i < 5; i++) await p.click('[data-act=month][data-k="-1"]'); await p.shot('wrap-stamp'); await p.click('.wr-re'); assert.match(await p.text('.wr-in'), /^Aug August S\$3,040 Saved, S\$470 above target/); assert.equal(await p.locator('[data-wr=trim]').count(), 0); await p.click('[data-wr=next]');
    // 8 x 3,040 - 600 saved. If the rest goes to budget, that plus 4 x 2,570, less the 600 of Special Spending budget left.
    const b = await p.text('.wr-in'); assert.match(b, /2026 savings, projected S\$33,400 S\$3,760 above target\. S\$23,720 saved so far\./); assert.match(b, /S\$33,400Projected/); assert.match(b, /Change from July \+S\$470 Everyday .* S\$600 of S\$1,200 spent this year S\$0 within budget/);
    await p.click('[data-wr=done]'); assert.equal(await p.locator('.wr').count(), 0); const w = (await p.saved()).settings.wraps; assert.equal(w.month, '2026-08'); await p.click('[data-act=tab][data-tab=ledger], [data-tab=ledger]'); await p.tab('stats');
  },
  async 'wraps hold up for a year that started part-way, and without budgets'() {
    const late = JSON.parse(JSON.stringify(F.full)); Object.keys(late.months).forEach(k => { if (k < '2026-09') delete late.months[k]; });
    let p = await open({ data: late }); await p.click('.wr-card [data-wr=month]'); await p.click('[data-wr=next]');
    // Four months: 3 x 3,040 + 2,940 - 900 saved, against 4 x 2,570 - 1,200. The 300 of Special Spending left at the end stays saved.
    assert.match(await p.text('.wr-in'), /Saved in 2026 S\$11,160 S\$2,080 above target\. S\$9,080Target S\$11,160Saved S O N D Change from November \+S\$670 .* Special Spending S\$900 of S\$1,200 spent this year \+S\$300 left unspent/); await p.click('[data-wr=done]');
    await p.click('.wr-card [data-wr=year]'); for (let i = 0; i < 3; i++) await p.click('[data-wr=next]'); assert.match(await p.text('.wr-in'), /That's S\$2,404 a month, S\$386 less than the 4 months you have in 2026/); await p.shot('wrap-year-part');
    const none = JSON.parse(JSON.stringify(F.full)); none.settings.categories.forEach(c => { c.budget = null; });
    p = await open({ data: none, ready: '.hero' }); assert.deepEqual(await p.locator('.wr-card [data-wr]').evaluateAll(l => l.map(b => b.dataset.wr)), ['month', 'year']);
    await p.click('.wr-card [data-wr=month]'); assert.match(await p.text('.wr-in'), /^Dec December S\$2,940 Saved Done$/); await p.click('[data-wr=done]'); await p.click('.wr-card [data-wr=year]'); await p.click('[data-wr=next]'); assert.match(await p.text('.wr-in'), /Earned to saved You kept S\$34,880 of S\$48,000/);
  },
  async 'wraps only show with enough to go on, and say when payments are still to check'() {
    let p = await open(); assert.deepEqual(await p.locator('.wr-card [data-wr]').evaluateAll(l => l.map(b => b.dataset.wr)), ['week', 'month']);
    await p.click('.wr-card [data-wr=month]'); assert.match(await p.text('.wr-in'), /December S\$/); assert.equal(await p.locator('[data-wr=trim]').count(), 0); await p.keyboard.press('Escape');
    const data = JSON.parse(JSON.stringify(F)); data.settings.level = 'track'; p = await open({ data }); assert.equal(await p.locator('.wr-card, .wr-re').count(), 0);
    const d2 = JSON.parse(JSON.stringify(F.full)); d2.settings.level = 'budget'; d2.inbox.pending[0].date = '2027-01-08'; p = await open({ data: d2 }); assert.match(await p.text('.wr-card'), /^Ready to wrap Your week 1 payment from then still to check$/);
    await p.click('.wr-card [data-wr=week]'); await p.click('[data-wr=next]'); assert.doesNotMatch(await p.text('.wr-in'), /savings/); await p.click('[data-wr=done]'); assert.equal(await p.locator('.wr-card').count(), 0);
  },
  async 'restoring a backup works and starts undo afresh'() {
    const p = await open(); await p.tab('budget'); await p.fill('#b-food', '610'); await p.press('#b-food', 'Tab'); await p.waitForTimeout(50);
    const months = { '2027-01': { month: '2027-01', txns: F.months['2027-01'].txns.slice(0, 2) } };
    await p.setInputFiles('#restore-file', { name: 'b.json', mimeType: 'application/json', buffer: Buffer.from(JSON.stringify({ app: 'snapledger', v: 1, settings: F.settings, months })) });
    await p.click('#sheet .btn.primary, #sheet [data-act=do-restore]'); await p.waitForTimeout(200);
    const d = await p.saved(); assert.deepEqual(Object.keys(d).filter(k => k.startsWith('month')), ['month:2027-01']); assert.equal(d.inbox.pending.length, 3); assert(await p.isDisabled('#undo'));
  },
  async 'pasted text still scans and adds'() {
    const p = await open(); await p.tab('import'); await p.fill('#imp-text', '12 Jan 2027 NOODLE BAR 9.90\n13 Jan 2027 GREEN GROCER 20.15'); await p.click('[data-act=imp-read]'); await p.waitForSelector('#rv-foot'); await p.waitForTimeout(50);
    assert.match(await p.text('#rv-list'), /Noodle Bar/i); await p.shot('scan-review');
    if (await p.locator('.ln-c.unsure').count()) for (let i = await p.locator('.ln-c.unsure').count(); i--;) { await p.locator('.ln-c.unsure').first().selectOption('food'); }
    await p.click('[data-act=imp-approve]'); await p.waitForTimeout(100); assert.equal((await p.saved())['month:2027-01'].txns.length, F.months['2027-01'].txns.length + 2);
  },
  async 'the welcome can be played with, then starts a ledger'() {
    const p = await open({ empty: true, noInbox: true }), next = () => p.click('.wr-welcome .btn[data-wr=next]'), buy = n => p.click(`[data-wl=buy] >> nth=${n}`), panel = () => p.getAttribute('#liqW', 'aria-label');
    assert.match(await panel(), /^S\$60 left today/); await p.shot('welcome-1');
    await buy(0); await p.waitForTimeout(80); assert.match(await panel(), /^S\$51 left today, of S\$60 allowance, S\$9 spent$/); assert.match(await p.text('.wl-tm'), /starts at S\$60 again/);
    await buy(2); await p.waitForTimeout(80); assert.match(await panel(), /^S\$38 over today, S\$98 spent of S\$60 allowance$/); assert.match(await p.text('.wl-tm'), /drops to S\$58, so the month stays on budget/); await p.shot('welcome-over');
    await p.click('[data-wl=unbuy]'); await p.waitForTimeout(80); assert.match(await panel(), /^S\$51 left/);
    await next(); await p.click('[data-wl=add]'); assert.match(await p.text('.wl-mail'), /S\$59\.45 logged in one tap/); assert.equal(await p.locator('.wl-ck').evaluateAll(e => e.filter(x => x.offsetParent).length), 3); await p.shot('welcome-2');
    await next(); assert.match(await p.text('.wl-sv'), /S\$1,840 .*S\$160 short of target/); await p.fill('#wl-r', '50'); assert.match(await p.text('.wl-sv'), /S\$2,000 .*On target/); await p.shot('welcome-3');
    await next(); assert.match(await p.text('.wr-in'), /S\$63 under.*Free, with no ads/); await p.shot('welcome-4');
    await p.click('[data-wl=start]'); assert.equal(await p.locator('.wr').count(), 0); assert.equal(await p.locator('#sheet .lv-opt').count(), 3); await p.shot('welcome-level');
    await p.click('[data-act=wl-start]'); await p.waitForTimeout(200); assert.match(await p.text('#sheet'), /Add your first card/);
    const d = await p.saved(); assert.equal(d.settings.level, 'budget'); assert.deepEqual(d.settings.accounts, []);
    await p.reload(); await p.waitForTimeout(400); assert.equal(await p.locator('.wr-welcome').count(), 0);
  },
  async 'closing the welcome leaves the example to look around, and an iPhone is sent to its Home Screen first'() {
    const p = await open({ empty: true, noInbox: true }); await p.click('.wr-x'); assert.match(await p.text('.banner'), /Example data/); await p.reload(); await p.waitForSelector('#liq'); assert.equal(await p.locator('.wr-welcome').count(), 0);
    const q = await open({ empty: true, noInbox: true, ua: 'Mozilla/5.0 (iPhone; CPU iPhone OS 18_0 like Mac OS X) AppleWebKit/605.1.15 Safari/604.1' }); for (let i = 0; i < 3; i++) await q.keyboard.press('ArrowRight');
    await q.click('[data-wl=start]'); assert.match(await q.text('.wr-welcome'), /Add to Home Screen/); await q.shot('welcome-home'); await q.click('[data-wl=stay]'); assert.equal(await q.locator('#sheet .lv-opt').count(), 3);
  },
  async 'the welcome opened from your own ledger shows only made-up figures, changes nothing and can be shared'() {
    const p = await open(), was = await p.saved(); await p.click('[data-act=settings]'); await p.evaluate(() => document.querySelectorAll('#sheet details').forEach(d => { d.open = true; })); await p.click('[data-act=wl-open]');
    assert.match(await p.getAttribute('#liqW', 'aria-label'), /^S\$60 left today/); await p.click('[data-wl=buy] >> nth=1'); for (let i = 0; i < 3; i++) await p.keyboard.press('ArrowRight');
    assert.equal(await p.locator('[data-wl=start]').count(), 0); await p.evaluate(() => { navigator.share = async x => { window.shared = x; }; }); await p.click('[data-wl=share]'); assert.deepEqual(Object.keys(await p.evaluate(() => window.shared)), ['title', 'text', 'url']); assert.equal(await p.evaluate(() => window.shared.url === location.origin + location.pathname), true);
    await p.click('.wr-two [data-wr=done]'); assert.match(await p.getAttribute('#liq', 'aria-label'), /S\$7 spent/); assert.deepEqual(await p.saved(), was);
  },
  async 'days off budget shrink the month by their share, from a trip or one by one, and can be undone'() {
    // Daily budgets: 1,250 over 31 days. Bills of 180 stay whole.
    const p = await open(); await p.tab('budget'); await p.click('#off summary'); assert.match(await p.text('.offc'), /January 2027/); await p.shot('off-none');
    await p.click('[data-act=off-trip]'); assert.deepEqual((await p.saved()).settings.off, ['2027-01-05', '2027-01-06', '2027-01-07', '2027-01-08']);
    assert.match(await p.text('.offc .st-note'), /^4 days off\. January's daily budgets add up to S\$1,089 instead of S\$1,250\.$/); assert.equal(await p.getAttribute('[data-act=off-trip]', 'aria-pressed'), 'true');
    await p.click('.offc [data-d="2027-01-08"]'); await p.click('.offc [data-d="2027-01-20"]'); assert.deepEqual((await p.saved()).settings.off, ['2027-01-05', '2027-01-06', '2027-01-07', '2027-01-20']);
    await p.shot('off-some'); assert.equal(await p.textContent('#bgt-total'), 'S$1,430');
    await p.click('.offc [data-act=off-month][data-k="1"]'); assert.match(await p.text('.offc'), /February 2027.*No days off in February/);
    await p.tab('stats'); assert.match(await p.text('.hero .bar-sub'), /of S\$1,269/); assert.match(await p.getAttribute('#liq', 'aria-label'), /of S\$40 allowance/);
    await p.click('#days summary'); assert.equal(await p.locator('#days .cal-d.off').count(), 4); assert.match(await p.text('#days .st-note >> nth=0'), /of 11 budget days/); assert.match(await p.text('.off-go'), /^4 days off budget$/); await p.shot('off-stats-days');
    await p.click('#undo'); assert.deepEqual((await p.saved()).settings.off, ['2027-01-05', '2027-01-06', '2027-01-07']); await p.click('#undo'); await p.click('#undo'); assert.deepEqual((await p.saved()).settings, F.settings);
  },
  async 'days off leave gross savings and the target as they were, raise net, and spending on them still counts'() {
    const fig = async p => { const t = await p.text('#savings'); return [+t.match(/S\$([\d,]+) gross savings/)[1].replace(',', ''), +t.match(/arget[^S]*S\$([\d,]+)/)[1].replace(',', ''), +t.match(/Net savings, projected S\$([\d,]+)/)[1].replace(',', '')]; };
    const p = await open(), a = await fig(p), withOff = (off, more = []) => ({ ...F, settings: { ...F.settings, off }, months: { ...F.months, '2027-01': { month: '2027-01', txns: F.months['2027-01'].txns.concat(more) } } });
    const q = await open({ data: withOff(['2027-01-20', '2027-01-21', '2027-01-22']) }), b = await fig(q); assert.deepEqual(b.slice(0, 2), a.slice(0, 2)); assert(Math.abs(b[2] - a[2] - 121) <= 1, `${a} ${b}`); assert.match(await q.text('#savings'), /Special Spending this month −S\$499 Budget from days off \+S\$121 Net/); await q.locator('#savings').scrollIntoViewIfNeeded(); await q.shot('cover-now');
    const o = await open({ data: withOff(['2027-01-14']), ready: '.off-big' }); assert.match(await o.text('.hero'), /Day off budget S\$7 of everyday spending today counts toward the rest of January/); await o.shot('off-today');
    await o.click('#days summary'); await o.click('.off-go'); await o.click('#sheet [data-d="2027-01-14"]'); await o.shot('off-sheet'); await o.click('#sheet [data-act=close-sheet]'); assert.equal(await o.locator('#liq').count(), 1);
    // 1,300 left in Food on a day off: 1,250 x 30/31 less 1,416.50 leaves nothing, so the allowance sits at its floor of half.
    const r = await open({ data: withOff(['2027-01-12'], [{ ...F.months['2027-01'].txns[5], id: 'big', d: '2027-01-12', amt: 1300 }]) }); assert.match(await r.getAttribute('#liq', 'aria-label'), /of S\$20 allowance/);
    const w = await open({ data: withOff(Array.from({ length: 31 }, (_, i) => '2027-01-' + String(i + 1).padStart(2, '0'))), ready: '.hero' }); assert.match(await w.text('.hero'), /Of your S\$180 budget/); assert.equal((await fig(w))[1], 2570);
  },
  async 'in a past month, days off pay for its Special Spending first, and only the rest is saved'() {
    // December: 4,000 in, 1,060 everyday and 170 bills, target 2,570. Six days off free 1,250 x 6/31 = 242.
    const D = F.full, dec = D.months['2026-12'], off = [14, 15, 16, 17, 18, 19].map(d => '2026-12-' + d), go = async (v, off) => {
      const p = await open({ data: { ...D, settings: { ...D.settings, ...(off ? { off } : {}) }, months: { ...D.months, '2026-12': { ...dec, txns: dec.txns.concat({ ...dec.txns[0], id: 'x', d: '2026-12-15', cat: 'trip', m: 'Hotel', amt: v }) } } } });
      await p.click('[data-act=month][data-k="-1"]'); return p; };
    const num = async (p, r) => +(await p.text('#savings')).match(r)[1].replace(',', ''), G = /S\$([\d,]+) gross savings/, T = /Target S\$([\d,]+)/, N = /Net savings S\$([\d,]+)/;
    const a = await go(1000), g = await num(a, G), n = await num(a, N); assert.equal(await num(a, T), 2570); assert.equal(g - 1000, n);
    const b = await go(1000, off); assert.equal(await num(b, T), 2570); assert.equal(await num(b, G), g - 242); assert.equal(await num(b, N), n); assert.match(await b.text('#savings'), /−S\$1,000 Budget from days off \+S\$242/);
    await b.click('[data-fold=sv] summary'); await b.waitForTimeout(100); assert.match(await b.text('.sv-year'), /Budget from days off \+S\$242/);
    const y = (await b.text('.sv-year')).match(/S\$([\d,]+)/g).map(x => +x.slice(2).replace(',', '')); assert(Math.abs(y[0] - y[1] + y[2] - y[3]) <= 2, String(y)); await b.locator('.sv-chart').scrollIntoViewIfNeeded(); await b.shot('cover-chart');
    await b.click('.wr-re'); assert.match(await b.text('.wr-in'), /S\$242 from days off went toward Special Spending/); await b.waitForTimeout(1800); await b.shot('cover-wrap');
    const c = await go(100, off); assert.equal(await num(c, G), g - 100); assert.equal(await num(c, T), 2570 + 142);
  },
  async 'the year wrap still adds up with days off in it'() {
    const D = F.full, off = ['2026-09-08', '2026-09-09', '2026-09-10'], p = await open({ data: { ...D, settings: { ...D.settings, off } } }); await p.click('.wr-card [data-wr=year]'); await p.click('[data-wr=next]'); await p.waitForTimeout(100);
    const s = await p.text('.wr-in'), n = (s.match(/(−?)S\$([\d,]+) (?=Target|Everyday|Special S|Saved)/g) || []).map(x => (x[0] === '−' ? -1 : 1) * x.replace(/[^\d]/g, ''));
    // 12 months at 2,570, plus 1,250 x 3/30 freed, less the 1,200 Special Spending budget.
    assert.equal(n.length, 4, s); assert.equal(n[0], 29765); assert(Math.abs(n[0] + n[1] + n[2] - n[3]) <= 2, String(n)); await p.shot('cover-year');
  },
  async 'the pop-up on days off shows once, leads to the calendar, and waits for budgets'() {
    for (const [w, h, dark] of [[390, 844, 0], [390, 844, 1], [360, 660, 0]]) {
      const p = await open({ w, h, dark, tip: true }); assert.match(await p.text('#sheet'), /Going away\? Take those days off your budget/); await p.shot(`tip-${w}-${dark}`);
      assert(await p.evaluate(() => { const s = document.querySelector('#sheet'); return s.scrollHeight - s.clientHeight <= 2; }), 'the pop-up scrolls at ' + w);
      await p.click('[data-act=off-show]'); const y = await p.evaluate(() => document.querySelector('#off').getBoundingClientRect().top); assert(y > 40 && y < 200, 'calendar at ' + y); assert(await p.isVisible('.offc')); await p.shot(`tip-show-${w}-${dark}`);
      assert.deepEqual((await p.saved()).settings, F.settings); await p.reopen(); assert(await p.isHidden('#sheet-wrap'));
    }
    const n = await open({ tip: true, empty: true, noInbox: true }); assert(await n.isHidden('#sheet-wrap'));
    const t = await open({ tip: true, ready: '.hero', data: { ...F, settings: { ...F.settings, categories: F.settings.categories.map(c => ({ ...c, budget: null })) } } }); assert(await t.isHidden('#sheet-wrap')); assert.equal(await t.evaluate(() => localStorage.getItem('snapledger:tip-off')), null);
  },
  async 'days off follow weekday and weekend amounts'() {
    // Food at 20 Monday to Thursday and 30 Friday to Sunday. In January 2027 that is 16 x 20 + 15 x 30 = 770. Friday 22 and Monday 25 take off 50.
    const p = await open({ data: { ...F, settings: { ...F.settings, off: ['2027-01-22', '2027-01-25'], allow: { cat: 'food', wd: 20, we: 30, from: 5 } } } }); await p.tab('budget');
    assert.match(await p.text('.offc .st-note'), /up to S\$1,328 instead of S\$1,420/);
  },
  async 'the week wrap adds up only budget days, and a week fully off gets none'() {
    const D = F.full, data = off => ({ ...D, settings: { ...D.settings, off } }), wk = [4, 5, 6, 7, 8, 9, 10].map(d => '2027-01-' + String(d).padStart(2, '0'));
    const p = await open({ data: data(wk.slice(1, 5).concat('2027-01-11')) }); await p.click('.wr-card [data-wr=week]'); await p.waitForTimeout(2600);
    // Three days at 40.32 is 121, less groceries of 61 on Sunday.
    assert.match(await p.text('.wr-in'), /S\$60 under/); assert.match(await p.text('.wr-runs'), /^S\$40 Off S\$40 a day$/); assert.match(await p.text('.wr-in'), /S\$242 for the week, with one day off budget.*S\$40 a day/); await p.shot('off-week');
    const q = await open({ data: data(wk) }); assert.equal(await q.locator('.wr-card [data-wr=week]').count(), 0);
  },
  async 'works offline, with its font and styles'() {
    const p = await open({ sw: true }); await p.evaluate(() => navigator.serviceWorker.ready); await p.waitForFunction(async () => { const k = (await caches.keys()).find(x => x.includes('-app-')); return k && await (await caches.open(k)).match('./fonts/newsreader.woff2'); }, null, { timeout: 20000 });
    await p.waitForTimeout(500); await new Promise(r => { server.close(r); server.closeAllConnections(); });
    try { await p.reload(); await p.waitForSelector('#liq'); assert(await p.evaluate(async () => { await document.fonts.ready; return document.fonts.check('16px "Newsreader"') && document.fonts.check('16px "Hanken Grotesk"') && getComputedStyle(document.body).getPropertyValue('--bg').trim() === '#FAF9F5'; })); }
    finally { await new Promise(r => server.listen(+new URL(base).port, r)); }
  }
};
for (const [w, h, dark] of [[390, 844, 0], [390, 844, 1], [360, 660, 0]]) tests[`every screen fits at ${w} wide, ${dark ? 'dark' : 'light'}`] = async () => {
  const q = await open({ w, h, dark, data: F.full });
  const v = await open({ w, h, dark, empty: true, noInbox: true });
  for (let i = 0; i < 4; i++) { if (i) await v.keyboard.press('ArrowRight'); else for (const n of [0, 1, 2, 2]) await v.click(`[data-wl=buy] >> nth=${n}`); await v.waitForTimeout(60);
    assert.deepEqual(await v.evaluate(() => { const e = document.querySelector('.wr-in'), r = e.getBoundingClientRect(); return [Math.max(0, e.scrollHeight - e.clientHeight), ...[...e.querySelectorAll('p,b,small,button,h2')].filter(x => { const b = x.getBoundingClientRect(); return b.width && (b.right > r.right + 1 || b.left < r.left - 1); }).map(x => x.textContent)]; }), [0], 'welcome page ' + (i + 1)); }
  for (const id of ['week', 'month', 'year']) { await q.click(`.wr-card [data-wr=${id}]`); for (let i = 1; ; i++) {
    const o = await q.evaluate(() => { const e = document.querySelector('.wr-in'), r = e.getBoundingClientRect(); return [e.scrollHeight - e.clientHeight, ...[...e.querySelectorAll('p,dt,dd,b,small,button,canvas')].filter(x => { const b = x.getBoundingClientRect(); return b.width && (b.right > r.right + 1 || b.left < r.left - 1); }).map(x => x.className + ' ' + x.textContent)]; });
    assert(o[0] <= 2 && o.length === 1, `${id} wrap, page ${i}: ${o}`); await q.shot(`${dark ? 'dark' : 'light'}${w}-wrap-${id}-${i}`); if (await q.locator('.wr.last').count()) break; await q.click('[data-wr=next]'); } await q.click('[data-wr=done]'); }
  const p = await open({ w, h, dark }), n = `${dark ? 'dark' : 'light'}${w}`;
  for (const t of ['stats', 'ledger', 'import', 'budget', 'cards']) { await p.tab(t); assert(await p.evaluate(() => document.documentElement.scrollWidth <= innerWidth), t + ' is wider than the screen'); if (SHOTS) { await p.waitForTimeout(300); await p.screenshot({ path: path.join(SHOTS, `${n}-${t}.png`), fullPage: true }); } }
  await p.click('#fab'); await p.amt(8); await p.shot(n + '-add'); await p.click('#sheet-wrap', { position: { x: 10, y: 10 } });
  await p.tab('stats'); await p.click('.spb-go'); await p.shot(n + '-special'); await p.click('#sheet [data-act=close-sheet]');
  await p.click('[data-act=ib-review]'); await p.shot(n + '-review'); await p.click('[aria-label=Settings]'); await p.shot(n + '-settings');
};

(async () => {
  await new Promise(r => server.listen(0, r)); base = `http://localhost:${server.address().port}/`;
  browser = await chromium.launch();
  let bad = 0; const only = process.argv[2], list = Object.entries(tests).filter(([n]) => !only || n.includes(only)), last = list.filter(([n]) => n.includes('offline'));
  const run = async ([n, f]) => { try { await f(); console.log('ok   ' + n); } catch (e) { bad++; console.log('FAIL ' + n + '\n     ' + String(e.message).split('\n').slice(0, 14).join('\n     ')); } };
  await Promise.all(list.filter(x => !last.includes(x)).map(run)); for (const x of last) await run(x);
  if (errors.length) { bad++; console.log('Page errors:\n' + [...new Set(errors)].join('\n')); }
  console.log(`${list.length - bad} of ${list.length} passed`); await browser.close(); server.close(); process.exit(bad ? 1 : 0);
})();
