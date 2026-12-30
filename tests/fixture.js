// A made-up ledger, in the shape the app stores, for Thursday 14 January 2027.
const cats = [['food', 'Food & Drinks', 'exp', 600], ['groceries', 'Groceries', 'exp', 300], ['transport', 'Transport', 'exp', 150], ['shopping', 'Shopping', 'exp', 200], ['bills', 'Bills & Utilities', 'exp', 180, 'monthly'],
  ['fun', 'Entertainment', 'exp', null], ['pets', 'Pets', 'exp', null], ['trip', 'Lisbon trip', 'sp', null], ['special', 'Others', 'sp', null], ['salary', 'Salary', 'inc', null]]
  .map(([id, name, type, budget, freq]) => Object.assign({ id, name, type, budget }, freq ? { freq } : {}, id === 'trip' ? { from: '2027-01-05', to: '2027-01-08' } : {}));
let n = 0;
const tx = (d, cat, m, amt, acc = 'visa', more = {}) => Object.assign({ id: 't' + (++n), d, amt, type: cat === 'salary' ? 'inc' : 'exp', acc, cat, m, raw: '', src: 'manual', t: 1700000000000 + n }, more);
const months = {
  '2026-11': [tx('2026-11-03', 'food', 'Noodle Bar', 14.5), tx('2026-11-20', 'groceries', 'Green Grocer', 82.1), tx('2026-11-25', 'salary', 'Salary', 4000, 'bank')],
  '2026-12': [tx('2026-12-02', 'food', 'Noodle Bar', 15.2), tx('2026-12-09', 'shopping', 'Paper Shop', 48), tx('2026-12-25', 'salary', 'Salary', 4000, 'bank')],
  '2027-01': [tx('2027-01-02', 'bills', 'Phone bill', 40, 'bank'), tx('2027-01-05', 'trip', 'Tram tickets', 24), tx('2027-01-06', 'trip', 'Old Town Hotel', 380), tx('2027-01-07', 'special', 'Desk lamp', 95, 'bank'),
    tx('2027-01-10', 'groceries', 'Green Grocer', 61.3), tx('2027-01-12', 'food', 'Noodle Bar', 13.8), tx('2027-01-13', 'transport', 'City Cab', 11.4, 'bank'), tx('2027-01-14', 'food', 'Corner Cafe', 6.5),
    tx('2027-01-13', 'food', 'Team dinner', 90, 'visa', { owed: { by: 'friends', amt: 60 } })]
};
const settings = { v: 3, cur: 'S$', level: 'plan', setupHidden: true, rules: {}, expIncome: 4000, spBudgets: { 2027: 2400 }, categories: cats,
  accounts: [{ id: 'visa', name: 'Everyday Visa', last4: '1111', kind: 'credit' }, { id: 'bank', name: 'City Bank', last4: '2222', kind: 'debit' }] };
const mail = (id, raw, amount, date) => ({ id, src: 'dbs', card: '', label: 'DBS', accText: '', kind: 'exp', raw, amount, date, at: date + 'T04:00:00Z', text: `${raw} ${amount}` });
const inbox = { url: 'https://inbox.invalid/x', key: 'k', seen: { m1: 1799900000, m2: 1799900000, m3: 1799900000 }, lastOk: 1, pending: [mail('m1', 'CORNER CAFE', 7.2, '2027-01-14'), mail('m2', 'GREEN GROCER', 33.4, '2027-01-14'), mail('m3', 'ZZQ HOLDINGS', 21, '2027-01-13')] };
module.exports = { settings, months: Object.fromEntries(Object.entries(months).map(([k, txns]) => [k, { month: k, txns }])), inbox };
