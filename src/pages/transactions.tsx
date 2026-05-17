import { useEffect, useMemo, useState } from 'react';
import { Area, AreaChart, CartesianGrid, XAxis, YAxis } from 'recharts';
import { AlertCircle, RefreshCw, ReceiptText, TrendingUp, TrendingDown, Activity, X } from 'lucide-react';

import TransactionTable from '@/components/transaction-table';
import { Button } from '@/components/ui/button';
import { ChartContainer, ChartTooltip, ChartTooltipContent, type ChartConfig } from '@/components/ui/chart';
import { cn } from '@/lib/utils';
import { listCategories, type Category } from '@/services/categories';
import { resolveCategoryReview } from '@/services/review-resolution';
import { listTransactions, type Transaction } from '@/services/transactions';

import { Line, LineChart } from 'recharts';

const netChartConfig = {
  net: {
    label: 'Net Balance',
    color: 'url(#netGradient)',
  },
} satisfies ChartConfig;

function formatCurrency(value: number, currency = 'KZT') {
  return new Intl.NumberFormat('en-US', {
    style: 'currency',
    currency,
    maximumFractionDigits: 0,
  }).format(value);
}

function TransactionsPage() {
  const [transactions, setTransactions] = useState<Transaction[]>([]);
  const [categories, setCategories] = useState<Category[]>([]);
  const [selectedTransaction, setSelectedTransaction] = useState<Transaction | null>(null);
  const [selectedCategoryId, setSelectedCategoryId] = useState('');
  const [isLoading, setIsLoading] = useState(true);
  const [isSavingCategory, setIsSavingCategory] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [chartMode, setChartMode] = useState<'net' | 'incr' | 'decr'>('net');

  const openReviewItem = useMemo(() => {
    return selectedTransaction?.reviewItems.find(item => item.status === 'OPEN') ?? null;
  }, [selectedTransaction]);

const netChartData = useMemo(() => {
  return [...transactions]
    .sort((a, b) => new Date(a.occurredAt).getTime() - new Date(b.occurredAt).getTime())
    .map((transaction, index) => {
      const amount = Number(transaction.amount);
      const delta = transaction.direction === 'INCOME' ? amount : -amount;

      const dateStr = transaction.occurredAt;
      const parsedDate = new Date(dateStr);
      const timeStr = !Number.isNaN(parsedDate.getTime())
        ? parsedDate.toLocaleTimeString('en-US', { hour: '2-digit', minute: '2-digit' })
        : '';

      return {
        index: index + 1,
        time: timeStr || `#${index + 1}`,
        delta,
        merchant: transaction.normalizedMerchantName ?? transaction.rawMerchantLabel ?? 'Transaction',
      };
    });
}, [transactions]);

const incChartData = useMemo(() => {
  return [...transactions]
    .sort((a, b) => new Date(a.occurredAt).getTime() - new Date(b.occurredAt).getTime())
    .filter(t => t.direction === 'INCOME')
    .map((transaction, index) => {
      const amount = Number(transaction.amount);

      const dateStr = transaction.occurredAt;
      const parsedDate = new Date(dateStr);
      const timeStr = !Number.isNaN(parsedDate.getTime())
        ? parsedDate.toLocaleTimeString('en-US', { hour: '2-digit', minute: '2-digit' })
        : '';

      return {
        index: index + 1,
        time: timeStr || `#${index + 1}`,
        delta: amount,
        merchant: transaction.normalizedMerchantName ?? transaction.rawMerchantLabel ?? 'Transaction',
      };
    });
}, [transactions]);

const decrChartData = useMemo(() => {
  return [...transactions]
    .sort((a, b) => new Date(a.occurredAt).getTime() - new Date(b.occurredAt).getTime())
    .filter(t => t.direction === 'EXPENSE')
    .map((transaction, index) => {
      const amount = Number(transaction.amount);

      const dateStr = transaction.occurredAt;
      const parsedDate = new Date(dateStr);
      const timeStr = !Number.isNaN(parsedDate.getTime())
        ? parsedDate.toLocaleTimeString('en-US', { hour: '2-digit', minute: '2-digit' })
        : '';

      return {
        index: index + 1,
        time: timeStr || `#${index + 1}`,
        delta: -amount,
        merchant: transaction.normalizedMerchantName ?? transaction.rawMerchantLabel ?? 'Transaction',
      };
    });
}, [transactions]);

const currentChartData = chartMode === 'incr' ? incChartData : chartMode === 'decr' ? decrChartData : netChartData;

const yAxisDomain = useMemo<[number, number]>(() => {
  if (currentChartData.length === 0) {
    return [-1, 1];
  }

  const values = currentChartData.map(point => point.delta);
  const minValue = Math.min(...values);
  const maxValue = Math.max(...values);
  const range = maxValue - minValue;
  const padding = range === 0 ? Math.max(Math.abs(maxValue) * 0.1, 1) : range * 0.1;

  return [minValue - padding, maxValue + padding];
}, [currentChartData]);

  useEffect(() => {
    void loadPageData();
  }, []);

  async function loadPageData() {
    setIsLoading(true);

    try {
      const [nextTransactions, nextCategories] = await Promise.all([listTransactions(), listCategories()]);

      setTransactions(nextTransactions);
      setCategories(nextCategories);
      setErrorMessage(null);
    } catch (error) {
      setErrorMessage(error instanceof Error ? error.message : 'Failed to load page data.');
    } finally {
      setIsLoading(false);
    }
  }

  async function refreshTransactions() {
    setIsLoading(true);

    try {
      const nextTransactions = await listTransactions();
      setTransactions(nextTransactions);
      setErrorMessage(null);
    } catch (error) {
      setErrorMessage(error instanceof Error ? error.message : 'Failed to load transactions.');
    } finally {
      setIsLoading(false);
    }
  }

  function openCategoryModal(transaction: Transaction) {
    setSelectedTransaction(transaction);
    setSelectedCategoryId(transaction.category?.id ?? '');
  }

  function closeCategoryModal() {
    setSelectedTransaction(null);
    setSelectedCategoryId('');
  }

  async function handleSaveCategory() {
    if (!selectedTransaction || !selectedCategoryId) {
      return;
    }

    if (!openReviewItem) {
      setErrorMessage('This transaction does not have an open review item.');
      return;
    }

    setIsSavingCategory(true);

    try {
      const updatedTransaction = await resolveCategoryReview({
        transactionId: selectedTransaction.id,
        reviewItemId: openReviewItem.id,
        categoryId: selectedCategoryId,
      });

      setTransactions(currentTransactions =>
        currentTransactions.map(transaction =>
          transaction.id === updatedTransaction.id ? updatedTransaction : transaction,
        ),
      );

      closeCategoryModal();
      setErrorMessage(null);
    } catch (error) {
      setErrorMessage(error instanceof Error ? error.message : 'Failed to update category.');
    } finally {
      setIsSavingCategory(false);
    }
  }

  return (
    <main className="px-6 py-10">
      <section className="mx-auto flex w-full max-w-6xl flex-col gap-6">
        <div className="rounded-xl border border-border bg-card p-8 shadow-sm">
          <div className="flex flex-col gap-4 md:flex-row md:items-end md:justify-between">
            <div className="max-w-2xl space-y-3">
              <p className="text-xs font-semibold uppercase tracking-[0.24em] text-primary">Transactions</p>
              <h2 className="text-3xl font-semibold text-foreground">Transaction workspace</h2>
              <p className="text-sm text-muted-foreground">
                Review imported ledger activity, categorization results, and items that still need attention.
              </p>
            </div>

            <div className="flex items-center gap-3">
              <div className="inline-flex items-center gap-2 rounded-full border border-border bg-muted/40 px-4 py-2 text-sm text-muted-foreground">
                <ReceiptText className="size-4" />
                {transactions.length} transaction{transactions.length === 1 ? '' : 's'}
              </div>

              <Button type="button" variant="outline" onClick={() => void refreshTransactions()} disabled={isLoading}>
                <RefreshCw className={cn(isLoading ? 'animate-spin' : '')} />
                Refresh
              </Button>
            </div>
          </div>
        </div>

        <div className="rounded-xl border border-border bg-card p-8 shadow-sm">
          <div className="mb-8 flex flex-col gap-2">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm font-medium text-muted-foreground">
                  {chartMode === 'incr' ? 'Total income' : chartMode === 'decr' ? 'Total expenses' : 'Last delta'}
                </p>
                <h3 className="text-4xl font-semibold text-foreground">{formatCurrency(Math.abs(currentChartData.at(-1)?.delta ?? 0))}</h3>
                <p className="text-sm text-muted-foreground">
                  {chartMode === 'incr'
                    ? 'Income amounts from imported transactions.'
                    : chartMode === 'decr'
                    ? 'Expense amounts from imported transactions.'
                    : 'Individual transaction amount (positive = income, negative = expense).'}
                </p>
              </div>
              <div className="flex items-center gap-1 rounded-lg border border-border bg-muted/30 p-1">
                <button
                  type="button"
                  onClick={() => setChartMode('net')}
                  className={`rounded-md p-2 transition-colors ${
                    chartMode === 'net' ? 'bg-background text-foreground shadow-sm' : 'text-muted-foreground hover:text-foreground'
                  }`}
                >
                  <Activity className="size-4" />
                </button>
                <button
                  type="button"
                  onClick={() => setChartMode('incr')}
                  className={`rounded-md p-2 transition-colors ${
                    chartMode === 'incr' ? 'bg-background text-foreground shadow-sm' : 'text-muted-foreground hover:text-foreground'
                  }`}
                >
                  <TrendingUp className="size-4" />
                </button>
                <button
                  type="button"
                  onClick={() => setChartMode('decr')}
                  className={`rounded-md p-2 transition-colors ${
                    chartMode === 'decr' ? 'bg-background text-foreground shadow-sm' : 'text-muted-foreground hover:text-foreground'
                  }`}
                >
                  <TrendingDown className="size-4" />
                </button>
              </div>
            </div>
          </div>

   <ChartContainer config={netChartConfig} className="h-[500px] w-full">
  <AreaChart accessibilityLayer data={currentChartData} margin={{ left: 12, right: 12 }}>
    <defs>
      <linearGradient id="netGradient" x1="0" y1="0" x2="0" y2="1">
        <stop offset="0%" stopColor="#22c55e" />
        <stop offset="45%" stopColor="#22c55e" />
        <stop offset="55%" stopColor="#ef4444" />
      </linearGradient>
      <linearGradient id="greenGradient" x1="0" y1="0" x2="0" y2="1">
        <stop offset="0%" stopColor="#22c55e" />
        <stop offset="100%" stopColor="#22c55e" />
      </linearGradient>
      <linearGradient id="redGradient" x1="0" y1="0" x2="0" y2="1">
        <stop offset="0%" stopColor="#ef4444" />
        <stop offset="100%" stopColor="#ef4444" />
      </linearGradient>
    </defs>

    <CartesianGrid vertical={false} />

    <XAxis dataKey="time" tickLine={false} axisLine={false} tickMargin={10} />

    <YAxis
      domain={yAxisDomain}
      tickLine={false}
      axisLine={false}
      tickMargin={10}
      tickFormatter={value => `${Number(value) / 1000}k`}
    />

    <ChartTooltip
      cursor={true}
      content={
        <ChartTooltipContent
          labelFormatter={(_, payload) => {
            const item = payload?.[0]?.payload;

            if (!item) return '';

            return `${item.index}. ${item.merchant ?? 'Transaction'} — ${item.time}`;
          }}
          formatter={(value, name, item) => {
            const payload = item.payload as {
              delta?: number;
            };

            return [
              formatCurrency(payload.delta ?? 0),
              chartMode === 'incr' ? 'Income' : chartMode === 'decr' ? 'Expense' : 'Delta',
            ];
          }}
        />
      }
    />

    <Area
      type="natural"
      dataKey="delta"
      stroke={chartMode === 'incr' ? '#22c55e' : chartMode === 'decr' ? '#ef4444' : 'url(#netGradient)'}
      strokeWidth={3}
      fill={chartMode === 'incr' ? 'url(#greenGradient)' : chartMode === 'decr' ? 'url(#redGradient)' : 'url(#netGradient)'}
      fillOpacity={0.2}
      dot={false}
      activeDot={{
        r: 6,
        stroke: chartMode === 'incr' ? '#22c55e' : chartMode === 'decr' ? '#ef4444' : 'url(#netGradient)',
        strokeWidth: 2,
        fill: 'white',
      }}
    />
  </AreaChart>
</ChartContainer>
        </div>

        {errorMessage ? (
          <div className="flex items-start gap-3 rounded-lg border border-destructive/20 bg-destructive/5 px-4 py-3 text-sm text-foreground">
            <AlertCircle className="mt-0.5 size-4 text-destructive" />
            <span>{errorMessage}</span>
          </div>
        ) : null}

        <TransactionTable
          transactions={transactions}
          isLoading={isLoading}
          emptyMessage="No transactions available yet. Upload and process a file first."
          onCategoryClick={openCategoryModal}
        />
      </section>

      {selectedTransaction ? (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-background/80 px-4 backdrop-blur-sm">
          <div className="w-full max-w-lg rounded-xl border border-border bg-card p-6 shadow-lg">
            <div className="flex items-start justify-between gap-4">
              <div>
                <p className="text-xs font-semibold uppercase tracking-[0.24em] text-primary">Category review</p>
                <h3 className="mt-2 text-xl font-semibold text-foreground">
                  {selectedTransaction.normalizedMerchantName ?? selectedTransaction.rawMerchantLabel ?? 'Transaction'}
                </h3>
              </div>

              <button
                type="button"
                onClick={closeCategoryModal}
                className="rounded-md p-1 text-muted-foreground hover:bg-muted hover:text-foreground"
              >
                <X className="size-5" />
              </button>
            </div>

            <div className="mt-6 space-y-4 text-sm">
              <div className="grid grid-cols-2 gap-3">
                <div className="rounded-lg border border-border bg-muted/30 p-3">
                  <p className="text-xs text-muted-foreground">Amount</p>
                  <p className="mt-1 font-medium text-foreground">
                    {selectedTransaction.amount} {selectedTransaction.currency}
                  </p>
                </div>

                <div className="rounded-lg border border-border bg-muted/30 p-3">
                  <p className="text-xs text-muted-foreground">Direction</p>
                  <p className="mt-1 font-medium text-foreground">{selectedTransaction.direction}</p>
                </div>

                <div className="rounded-lg border border-border bg-muted/30 p-3">
                  <p className="text-xs text-muted-foreground">Business type</p>
                  <p className="mt-1 font-medium text-foreground">{selectedTransaction.businessType ?? 'Unknown'}</p>
                </div>

                <div className="rounded-lg border border-border bg-muted/30 p-3">
                  <p className="text-xs text-muted-foreground">Confidence</p>
                  <p className="mt-1 font-medium text-foreground">
                    {selectedTransaction.merchantConfidence === null
                      ? 'Unknown'
                      : `${Math.round(selectedTransaction.merchantConfidence * 100)}%`}
                  </p>
                </div>
              </div>

              <div>
                <p className="text-xs text-muted-foreground">Raw merchant label</p>
                <p className="mt-1 rounded-lg border border-border bg-muted/30 p-3 text-foreground">
                  {selectedTransaction.rawMerchantLabel ?? 'Unknown'}
                </p>
              </div>

              <div>
                <label className="text-xs text-muted-foreground" htmlFor="categoryId">
                  Category
                </label>

                <select
                  id="categoryId"
                  value={selectedCategoryId}
                  onChange={event => setSelectedCategoryId(event.target.value)}
                  className="mt-1 w-full rounded-md border border-border bg-background px-3 py-2 text-sm text-foreground outline-none focus:ring-2 focus:ring-ring"
                >
                  <option value="">Select category</option>
                  {categories.map(category => (
                    <option key={category.id} value={category.id}>
                      {category.name}
                    </option>
                  ))}
                </select>
              </div>

              {openReviewItem ? (
                <div className="rounded-lg border border-border bg-muted/30 p-3">
                  <p className="text-xs text-muted-foreground">Open review item</p>
                  <p className="mt-1 text-foreground">{openReviewItem.message}</p>
                </div>
              ) : (
                <div className="rounded-lg border border-yellow-500/30 bg-yellow-500/10 p-3 text-sm">
                  This transaction has no open review item. The current backend endpoint expects one.
                </div>
              )}
            </div>

            <div className="mt-6 flex justify-end gap-3">
              <Button type="button" variant="outline" onClick={closeCategoryModal}>
                Cancel
              </Button>

              <Button
                type="button"
                onClick={() => void handleSaveCategory()}
                disabled={!selectedCategoryId || !openReviewItem || isSavingCategory}
              >
                {isSavingCategory ? 'Saving...' : 'Save category'}
              </Button>
            </div>
          </div>
        </div>
      ) : null}
    </main>
  );
}

export default TransactionsPage;
