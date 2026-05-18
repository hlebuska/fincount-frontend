export type AnalysisPeriodType = 'WEEK' | 'MONTH' | 'ALL_TIME'

export type AnalysisStat = {
  id: string
  userId: string
  periodType: AnalysisPeriodType
  periodStart: string
  periodEnd: string
  dimensionType: 'OVERALL' | 'CATEGORY' | 'MERCHANT'
  dimensionKey: string | null
  dimensionLabel: string | null
  metric: 'TOTAL_INCOME' | 'TOTAL_EXPENSE' | 'NET_CASHFLOW' | 'TRANSACTION_COUNT'
  value: number
  currency: string | null
  computedAt: string
}

export type AnalysisSignal = {
  id: string
  userId: string
  type: 'CATEGORY_INCREASE' | 'CATEGORY_DECREASE' | 'HIGH_UNCATEGORIZED_SHARE' | 'TOP_CATEGORY_CHANGED'
  severity: 'INFO' | 'NOTICE' | 'WARNING'
  periodType: AnalysisPeriodType
  periodStart: string
  periodEnd: string
  dimensionKey: string | null
  dimensionLabel: string | null
  currency: string | null
  title: string
  description: string
  evidenceJson: Record<string, unknown> | null
  computedAt: string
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

export async function listAnalysisStats(periodType?: AnalysisPeriodType): Promise<AnalysisStat[]> {
  const query = periodType ? `?periodType=${periodType}` : ''
  const response = await fetch(`${apiBaseUrl}/analysis/stats${query}`)

  return parseResponse<AnalysisStat[]>(response)
}

export async function listAnalysisSignals(periodType?: AnalysisPeriodType): Promise<AnalysisSignal[]> {
  const query = periodType ? `?periodType=${periodType}` : ''
  const response = await fetch(`${apiBaseUrl}/analysis/signals${query}`)

  return parseResponse<AnalysisSignal[]>(response)
}
