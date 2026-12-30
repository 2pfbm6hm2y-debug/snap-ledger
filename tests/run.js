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
  const c = await browser.newContext({ viewport: { width: opt.w || 390, height: opt.h || 844 }, colorScheme: opt.dark ? 'dark' : 'light', hasTouch: true, timezoneId: 'Asia/Singapore', locale: 'en-SG', reducedMotion: opt.motion ? 'no-preference' : 'reduce', serviceWorkers: opt.sw ? 'allow' : 'block' });
  const p = await c.newPage();
  p.setDefaultTimeout(5000);
  p.on('pageerror', e => errors.push(e.stack.slice(0, 400)));
  await p.clock.setFixedTime(NOW);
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
  await p.waitForSelector(opt.empty ? '#sheet h2, .banner' : '#liq');
  p.text = async s => (await p.innerText(s)).replace(/\s+/g, ' ').trim();
  p.tab = t => p.click(`[data-tab=${t}]`);
  p.saved = () => p.evaluate(() => new Promise(res => setTimeout(() => { const r = indexedDB.open('snapledger', 1); r.onsuccess = () => { const s = r.result.transaction('kv').objectStore('kv'), k = s.getAllKeys(), v = s.getAll(); v.onsuccess = () => { r.result.close(); res(Object.fromEntries(k.result.map((x, i) => [x, v.result[i]]))); }; }; }, 120)));
  p.keys = async s => { for (const x of s) await p.click(`#q-pad [data-k="${x}"]`); };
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
    await p.keys(['2', '0']); await p.waitForTimeout(400); const onScreen = await p.evaluate(() => document.querySelector('#f-kind').getBoundingClientRect().top);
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
      assert(await mid('#f-date') < await mid('#f-m')); assert(await mid('#f-m') < await mid('#f-amt')); assert(await mid('#f-amt') < await mid('#q-cat'));
      const at = () => p.evaluate(() => document.activeElement.id); assert.equal(await at(), 'f-m'); await p.keyboard.type('Test shop'); await p.keyboard.press('Enter');
      assert.equal(await at(), 'f-amt'); await p.keys(['7']); assert.equal(await p.inputValue('#f-amt'), '7'); assert.equal(await p.inputValue('#f-m'), 'Test shop');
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
  async 'adding is saved, and undo and redo are saved too'() {
    const p = await open(); await p.click('#fab'); await p.keys(['1', '2', '.', '5', '+', '2']);
    assert.match(await p.text('#q-after'), /Leaves S\$\d+ for today|over today/);
    await p.fill('#f-m', 'Test Bakery'); await p.click('#q-cat [data-id=food]'); await p.click('[data-act=save-tx]'); await p.waitForTimeout(50);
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
  async 'first open, example data, and starting a ledger'() {
    const p = await open({ empty: true, noInbox: true }); await p.waitForTimeout(300); await p.shot('welcome-1');
    for (let i = 0; i < 12 && !(await p.locator('#sheet .lv, #sheet [name=lv], #sheet [data-act=wl-pick]').count()); i++) { const n = p.locator('#sheet .sheet-actions .btn.primary, #sheet .btn.primary'); await n.first().click(); await p.shot('welcome-' + (i + 2)); }
    await p.locator('#sheet .btn.primary').first().click(); await p.waitForTimeout(200); await p.shot('welcome-end');
  },
  async 'works offline, with its font and styles'() {
    const p = await open({ sw: true }); await p.evaluate(() => navigator.serviceWorker.ready); await p.waitForFunction(async () => { const k = (await caches.keys()).find(x => x.includes('-app-')); return k && await (await caches.open(k)).match('./fonts/newsreader.woff2'); }, null, { timeout: 20000 });
    await p.waitForTimeout(500); await new Promise(r => { server.close(r); server.closeAllConnections(); });
    try { await p.reload(); await p.waitForSelector('#liq'); assert(await p.evaluate(async () => { await document.fonts.ready; return document.fonts.check('16px "Newsreader"') && document.fonts.check('16px "Hanken Grotesk"') && getComputedStyle(document.body).getPropertyValue('--bg').trim() === '#FAF9F5'; })); }
    finally { await new Promise(r => server.listen(+new URL(base).port, r)); }
  }
};
for (const [w, h, dark] of [[390, 844, 0], [390, 844, 1], [360, 660, 0]]) tests[`every screen fits at ${w} wide, ${dark ? 'dark' : 'light'}`] = async () => {
  const p = await open({ w, h, dark }), n = `${dark ? 'dark' : 'light'}${w}`;
  for (const t of ['stats', 'ledger', 'import', 'budget', 'cards']) { await p.tab(t); assert(await p.evaluate(() => document.documentElement.scrollWidth <= innerWidth), t + ' is wider than the screen'); if (SHOTS) { await p.waitForTimeout(300); await p.screenshot({ path: path.join(SHOTS, `${n}-${t}.png`), fullPage: true }); } }
  await p.click('#fab'); await p.keys(['8']); await p.shot(n + '-add'); await p.click('#sheet-wrap', { position: { x: 10, y: 10 } });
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
