import { LoaderCircle } from 'lucide-react';

import { cn } from '@/lib/utils';
import { type Transaction } from '@/services/transactions';

type TransactionTableProps = {
  transactions: Transaction[];
  isLoading?: boolean;
  emptyMessage: string;
  onCategoryClick?: (transaction: Transaction) => void;
};

function formatAmount(transaction: Transaction) {
  const amount = Number(transaction.amount);

  return new Intl.NumberFormat('en-US', {
    style: 'currency',
    currency: transaction.currency,
  }).format(transaction.direction === 'EXPENSE' ? -amount : amount);
}

function formatCategoryStatus(categoryStatus: string) {
  return categoryStatus.toLowerCase().replaceAll('_', ' ');
}

function TransactionTable({ transactions, isLoading = false, emptyMessage, onCategoryClick }: TransactionTableProps) {
  return (
    <div className="overflow-hidden rounded-xl border border-border bg-card shadow-sm">
      {isLoading ? (
        <div className="flex min-h-72 items-center justify-center text-sm text-muted-foreground">
          <LoaderCircle className="mr-2 size-4 animate-spin" />
          Loading transactions...
        </div>
      ) : transactions.length === 0 ? (
        <div className="flex min-h-72 items-center justify-center px-6 text-center text-sm text-muted-foreground">
          {emptyMessage}
        </div>
      ) : (
        <div className="overflow-x-auto">
          <table className="min-w-full text-left text-sm">
            <thead className="bg-muted/40 text-xs uppercase tracking-wide text-muted-foreground">
              <tr>
                <th className="px-4 py-3 font-medium">Date</th>
                <th className="px-4 py-3 font-medium">Merchant</th>
                <th className="px-4 py-3 font-medium">Raw Label</th>
                <th className="px-4 py-3 font-medium">Category</th>
                <th className="px-4 py-3 font-medium">Status</th>
                <th className="px-4 py-3 font-medium">Direction</th>
                <th className="px-4 py-3 font-medium">Amount</th>
                <th className="px-4 py-3 font-medium">Business Type</th>
                <th className="px-4 py-3 font-medium">Confidence</th>
                <th className="px-4 py-3 font-medium">Reviews</th>
              </tr>
            </thead>
            <tbody>
              {transactions.map(transaction => {
                const categorized = transaction.category !== null;

                return (
                  <tr
                    key={transaction.id}
                    className="border-t border-border align-top cursor-pointer"
                    onClick={() => onCategoryClick?.(transaction)}
                  >
                    <td className="whitespace-nowrap px-4 py-3 text-foreground">
                      {new Date(transaction.occurredAt).toLocaleString()}
                    </td>
                    <td className="px-4 py-3 font-medium text-foreground">
                      <div className="min-w-52">{transaction.normalizedMerchantName ?? 'Unknown merchant'}</div>
                    </td>
                    <td className="px-4 py-3 text-muted-foreground">
                      <div className="min-w-56">{transaction.rawMerchantLabel ?? '—'}</div>
                    </td>
                    <td className={cn('px-4 py-3 font-medium', categorized ? 'text-emerald-700' : 'text-amber-700')}>
                      <button className="text-left hover:underline cursor-pointer">
                        {transaction.category?.name ?? 'Unassigned'}
                      </button>
                    </td>
                    <td className="px-4 py-3">
                      <span
                        className={cn(
                          'rounded-full px-2.5 py-1 text-xs font-medium capitalize',
                          categorized ? 'bg-emerald-100 text-emerald-700' : 'bg-amber-100 text-amber-700',
                        )}
                      >
                        {formatCategoryStatus(transaction.categoryStatus)}
                      </span>
                    </td>
                    <td className="px-4 py-3 text-foreground">{transaction.direction.toLowerCase()}</td>
                    <td
                      className={cn(
                        'whitespace-nowrap px-4 py-3 font-medium',
                        transaction.direction === 'INCOME' ? 'text-emerald-600' : 'text-foreground',
                      )}
                    >
                      {formatAmount(transaction)}
                    </td>
                    <td className="px-4 py-3 text-foreground">{transaction.businessType ?? '—'}</td>
                    <td className="px-4 py-3 text-foreground">
                      {transaction.merchantConfidence === null
                        ? '—'
                        : `${Math.round(transaction.merchantConfidence * 100)}%`}
                    </td>
                    <td className="px-4 py-3 text-foreground">
                      {transaction.reviewItems.length === 0
                        ? '—'
                        : transaction.reviewItems.map(item => item.status.toLowerCase()).join(', ')}
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}

export default TransactionTable;
