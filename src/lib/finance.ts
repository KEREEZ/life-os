type Entry = { id: string; title: string; status: string; dueDate?: string | null; createdAt: string; metadata?: Record<string, any> };
export const financeCategories = ['Food', 'Transport', 'Shopping', 'Health', 'Education', 'Gaming', 'Entertainment', 'Bills', 'Other'];
export const amountOf = (i: Entry) => Number.isFinite(Number(i.metadata?.amount)) ? Number(i.metadata?.amount) : 0;
export const currencyOf = (i: Entry) => String(i.metadata?.currency || 'MAD').toUpperCase();
export const dateOf = (i: Entry) => (i.dueDate || i.createdAt).slice(0, 10);
export const categoryOf = (i: Entry) => String(i.metadata?.category || 'Other').trim() || 'Other';
export const recurring = (i: Entry) => !!i.metadata?.recurring && i.metadata.recurring !== 'one-time';
export function financeSummary(items: Entry[], month: string, today: string) {
  const mad = items.filter(i => currencyOf(i) === 'MAD');
  const opening = mad.filter(i => i.metadata?.openingBalance === true);
  const actual = mad.filter(i => !i.metadata?.openingBalance && ['income', 'expense'].includes(i.metadata?.kind) && (!recurring(i) || i.status === 'done') && dateOf(i) <= today);
  const transactions = actual.filter(i => dateOf(i).startsWith(month)).sort((a,b) => dateOf(b).localeCompare(dateOf(a)));
  const sum = (entries: Entry[], kind: string) => entries.filter(i => i.metadata?.kind === kind).reduce((s,i) => s + amountOf(i), 0);
  const income = sum(transactions, 'income'), expenses = sum(transactions, 'expense');
  const categories = new Map<string, number>();
  for (const i of transactions.filter(i => i.metadata?.kind === 'expense')) {
    const c = categoryOf(i); categories.set(c, (categories.get(c) || 0) + amountOf(i));
  }
  return { income, expenses, net: income - expenses, transactions,
    balance: opening.reduce((s,i) => s + amountOf(i),0) + sum(actual,'income') - sum(actual,'expense'), opening,
    categories: [...categories].map(([name, amount]) => ({name, amount})).sort((a,b) => b.amount-a.amount),
    bills: mad.filter(i => i.metadata?.kind === 'expense' && recurring(i) && i.status === 'active'),
    recurringIncome: mad.filter(i => i.metadata?.kind === 'income' && recurring(i) && i.status === 'active'),
    budgets: mad.filter(i => i.metadata?.kind === 'budget' && i.status === 'active'),
    goals: mad.filter(i => i.metadata?.kind === 'goal'),
  };
}
