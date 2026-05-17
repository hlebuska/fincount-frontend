export type TransactionReviewItem = {
  id: string
  status: string
  message: string
}

export type TransactionCategory = {
  id: string
  slug: string
  name: string
}

export type Transaction = {
  id: string
  amount: string
  currency: string
  direction: 'EXPENSE' | 'INCOME'
  occurredAt: string
  rawMerchantLabel: string | null
  normalizedMerchantName: string | null
  categoryStatus: string
  businessType: string | null
  merchantConfidence: number | null
  category: TransactionCategory | null
  reviewItems: TransactionReviewItem[]
}

const apiBaseUrl = import.meta.env.VITE_API_BASE_URL?.replace(/\/$/, '') ?? 'http://localhost:3000'

async function parseResponse<T>(response: Response): Promise<T> {
  if (response.ok) {
    return (await response.json()) as T
  }

  let message = 'Request failed.'

  try {
    const errorBody = (await response.json()) as { message?: string | string[] }

    if (Array.isArray(errorBody.message)) {
      message = errorBody.message.join(', ')
    } else if (typeof errorBody.message === 'string') {
      message = errorBody.message
    }
  } catch {
    message = response.statusText || message
  }

  throw new Error(message)
}

export async function listTransactions(): Promise<Transaction[]> {
  const response = await fetch(`${apiBaseUrl}/transactions`)

  return parseResponse<Transaction[]>(response)
}
