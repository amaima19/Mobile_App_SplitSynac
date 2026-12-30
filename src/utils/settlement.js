// Split an amount (paisa) equally; leftover paisa go one each to the first members.
export function splitEqually(amount, memberIds) {
  const n = memberIds.length;
  const base = Math.floor(amount / n);
  const remainder = amount - base * n;
  const shares = {};
  memberIds.forEach((id, i) => {
    shares[id] = base + (i < remainder ? 1 : 0);
  });
  return shares;
}

// Net balance = total paid - total share, adjusted by recorded payments.
// Positive = gets back, negative = owes.
export function computeBalances(memberIds, expenses, settlements = []) {
  const balances = {};
  memberIds.forEach((id) => (balances[id] = 0));

  expenses.forEach((e) => {
    balances[e.paid_by] = (balances[e.paid_by] || 0) + e.amount;
    const shares = splitEqually(e.amount, e.shared_by);
    Object.keys(shares).forEach((id) => {
      balances[id] = (balances[id] || 0) - shares[id];
    });
  });

  // a recorded payment: the payer has paid more, the receiver has received more
  settlements.forEach((s) => {
    balances[s.from_user] = (balances[s.from_user] || 0) + s.amount;
    balances[s.to_user] = (balances[s.to_user] || 0) - s.amount;
  });

  return balances;
}

// Greedy: repeatedly match the largest debtor with the largest creditor.
// Needs at most n-1 payments for n members.
export function computeSettlements(balances) {
  const debtors = [];
  const creditors = [];
  Object.keys(balances).forEach((id) => {
    if (balances[id] < 0) debtors.push({ id, amt: -balances[id] });
    else if (balances[id] > 0) creditors.push({ id, amt: balances[id] });
  });

  const payments = [];
  while (debtors.length && creditors.length) {
    debtors.sort((a, b) => b.amt - a.amt);
    creditors.sort((a, b) => b.amt - a.amt);
    const d = debtors[0];
    const c = creditors[0];
    const pay = Math.min(d.amt, c.amt);
    payments.push({ from: d.id, to: c.id, amount: pay });
    d.amt -= pay;
    c.amt -= pay;
    if (d.amt === 0) debtors.shift();
    if (c.amt === 0) creditors.shift();
  }
  return payments;
}

// paisa -> "Rs 1,200"
export function formatRs(paisa) {
  return 'Rs ' + (Math.abs(paisa) / 100).toLocaleString('en-US', { maximumFractionDigits: 2 });
}