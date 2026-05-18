const advisorBaseUrl = import.meta.env.VITE_ADVISOR_BASE_URL?.replace(/\/$/, '') ?? 'http://localhost:3003'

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

export type AdvisorConversation = {
  id: string
  title: string
  updatedAt: string
}

export type AdvisorTransactionCardBlock = {
  type: 'transaction_card'
  title: string
  transactions: Array<{
    id: string
    merchant: string
    occurredAt: string
    amount: number
    currency: string
    direction: 'EXPENSE' | 'INCOME'
    category: string
    categoryStatus: string
  }>
}

export type AdvisorChartBlock = {
  type: 'chart'
  chartType: 'bar' | 'line'
  title: string
  seriesLabel: string
  currency: string | null
  data: Array<{
    label: string
    value: number
  }>
}

export type AdvisorVisualBlock = AdvisorTransactionCardBlock | AdvisorChartBlock

export type AdvisorResponsePayload = {
  summary: string
  answer: string
  supportingFacts: string[]
  recommendations: string[]
  limitations: string[]
  blocks: AdvisorVisualBlock[]
}

export type AdvisorMessage = {
  id: string
  role: 'user' | 'assistant'
  text: string
  createdAt: string
  responseJson?: AdvisorResponsePayload | null
}

export type AdvisorQueryResponse = {
  conversationId: string
  title: string
  userMessage: AdvisorMessage
  assistantMessage: AdvisorMessage
}

export async function listAdvisorConversations(): Promise<AdvisorConversation[]> {
  const response = await fetch(`${advisorBaseUrl}/conversations`)
  return parseResponse<AdvisorConversation[]>(response)
}

export async function getAdvisorConversationMessages(conversationId: string): Promise<AdvisorMessage[]> {
  const response = await fetch(`${advisorBaseUrl}/conversations/${conversationId}/messages`)
  return parseResponse<AdvisorMessage[]>(response)
}

export async function submitAdvisorQuery(input: {
  conversationId?: string
  question: string
}): Promise<AdvisorQueryResponse> {
  const response = await fetch(`${advisorBaseUrl}/advisor/query`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
    },
    body: JSON.stringify(input),
  })

  return parseResponse<AdvisorQueryResponse>(response)
}
