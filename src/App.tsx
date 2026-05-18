import {
  useEffect,
  useRef,
  useState,
  type ChangeEvent,
  type CSSProperties,
  type FormEvent,
  type PointerEvent as ReactPointerEvent,
} from 'react'
import { AlertCircle, GripVertical, MessageSquarePlus, PanelRight, SendHorizonal } from 'lucide-react'
import ReactMarkdown from 'react-markdown'
import { Bar, BarChart, CartesianGrid, Line, LineChart, XAxis, YAxis } from 'recharts'
import { Navigate, Route, Routes } from 'react-router-dom'
import remarkGfm from 'remark-gfm'

import AppHeader from './components/app-header'
import { ChartContainer, ChartTooltip, ChartTooltipContent, type ChartConfig } from './components/ui/chart'
import { Button } from './components/ui/button'
import { Input } from './components/ui/input'
import { cn } from './lib/utils'
import CategoriesPage from './pages/categories'
import FileUploadPage from './pages/file-upload'
import InsightsPage from './pages/insights'
import TransactionsPage from './pages/transactions'
import {
  getAdvisorConversationMessages,
  listAdvisorConversations,
  submitAdvisorQuery,
  type AdvisorChartBlock,
  type AdvisorConversation,
  type AdvisorMessage,
  type AdvisorTransactionCardBlock,
  type AdvisorVisualBlock,
} from './services/advisor'

const MIN_SIDEBAR_WIDTH = 20
const MAX_SIDEBAR_WIDTH = 35
const DEFAULT_SIDEBAR_WIDTH = 26
const SIDEBAR_STORAGE_KEY = 'fincount-right-sidebar-width'

function clampSidebarWidth(width: number) {
  return Math.min(MAX_SIDEBAR_WIDTH, Math.max(MIN_SIDEBAR_WIDTH, width))
}

function formatCurrency(value: number, currency: string | null) {
  if (!currency) {
    return new Intl.NumberFormat('en-US', { maximumFractionDigits: 2 }).format(value)
  }

  return new Intl.NumberFormat('en-US', {
    style: 'currency',
    currency,
    maximumFractionDigits: 2,
  }).format(value)
}

function AdvisorTransactionCardBlock({ block }: { block: AdvisorTransactionCardBlock }) {
  return (
    <div className="mt-4 rounded-xl border border-border bg-muted/20 p-4">
      <p className="text-xs font-semibold uppercase tracking-[0.18em] text-primary">{block.title}</p>
      <div className="mt-3 space-y-3">
        {block.transactions.map((transaction) => (
          <div key={transaction.id} className="rounded-lg border border-border bg-background p-3">
            <div className="flex items-start justify-between gap-3">
              <div className="min-w-0">
                <p className="truncate font-medium text-foreground">{transaction.merchant}</p>
                <p className="mt-1 text-xs text-muted-foreground">{new Date(transaction.occurredAt).toLocaleString()}</p>
              </div>
              <p className={cn('shrink-0 text-sm font-semibold', transaction.direction === 'INCOME' ? 'text-emerald-600' : 'text-foreground')}>
                {formatCurrency(transaction.direction === 'EXPENSE' ? -transaction.amount : transaction.amount, transaction.currency)}
              </p>
            </div>
            <div className="mt-3 flex flex-wrap gap-2 text-xs text-muted-foreground">
              <span className="rounded-full border border-border bg-muted/40 px-2.5 py-1">{transaction.category}</span>
              <span className="rounded-full border border-border bg-muted/40 px-2.5 py-1">
                {transaction.categoryStatus.toLowerCase().replaceAll('_', ' ')}
              </span>
            </div>
          </div>
        ))}
      </div>
    </div>
  )
}

function AdvisorChartBlock({ block }: { block: AdvisorChartBlock }) {
  const chartConfig = {
    value: {
      label: block.seriesLabel,
      color: '#6366f1',
    },
  } satisfies ChartConfig

  return (
    <div className="mt-4 rounded-xl border border-border bg-muted/20 p-4">
      <p className="text-xs font-semibold uppercase tracking-[0.18em] text-primary">{block.title}</p>
      <div className="mt-4">
        <ChartContainer config={chartConfig} className="h-56 w-full">
          {block.chartType === 'bar' ? (
            <BarChart data={block.data}>
              <CartesianGrid vertical={false} />
              <XAxis dataKey="label" tickLine={false} axisLine={false} tickMargin={8} />
              <YAxis tickLine={false} axisLine={false} tickFormatter={(value) => formatCurrency(Number(value), block.currency)} />
              <ChartTooltip
                cursor={false}
                content={<ChartTooltipContent formatter={(value) => [formatCurrency(Number(value), block.currency), block.seriesLabel]} />}
              />
              <Bar dataKey="value" fill="var(--color-value)" radius={[8, 8, 0, 0]} />
            </BarChart>
          ) : (
            <LineChart data={block.data}>
              <CartesianGrid vertical={false} />
              <XAxis dataKey="label" tickLine={false} axisLine={false} tickMargin={8} />
              <YAxis tickLine={false} axisLine={false} tickFormatter={(value) => formatCurrency(Number(value), block.currency)} />
              <ChartTooltip
                cursor={false}
                content={<ChartTooltipContent formatter={(value) => [formatCurrency(Number(value), block.currency), block.seriesLabel]} />}
              />
              <Line type="monotone" dataKey="value" stroke="var(--color-value)" strokeWidth={3} dot={false} />
            </LineChart>
          )}
        </ChartContainer>
      </div>
    </div>
  )
}

function AdvisorVisualBlocks({ blocks }: { blocks: AdvisorVisualBlock[] }) {
  if (blocks.length === 0) {
    return null
  }

  return (
    <div>
      {blocks.map((block, index) => {
        if (block.type === 'transaction_card') {
          return <AdvisorTransactionCardBlock key={`${block.type}-${index}`} block={block} />
        }

        return <AdvisorChartBlock key={`${block.type}-${index}`} block={block} />
      })}
    </div>
  )
}

function ChatMessageContent({ message }: { message: AdvisorMessage }) {
  if (message.role === 'user') {
    return <span className="whitespace-pre-wrap">{message.text}</span>
  }

  return (
    <div>
      <ReactMarkdown
        remarkPlugins={[remarkGfm]}
        components={{
          p: ({ className, ...props }) => <p className={cn('whitespace-pre-wrap', className)} {...props} />,
          ul: ({ className, ...props }) => <ul className={cn('list-disc space-y-1 pl-5', className)} {...props} />,
          ol: ({ className, ...props }) => <ol className={cn('list-decimal space-y-1 pl-5', className)} {...props} />,
          li: ({ className, ...props }) => <li className={cn('whitespace-pre-wrap', className)} {...props} />,
          h3: ({ className, ...props }) => <h3 className={cn('mt-4 text-base font-semibold', className)} {...props} />,
          h4: ({ className, ...props }) => <h4 className={cn('mt-3 text-sm font-semibold', className)} {...props} />,
          strong: ({ className, ...props }) => <strong className={cn('font-semibold', className)} {...props} />,
        }}
      >
        {message.text}
      </ReactMarkdown>
      <AdvisorVisualBlocks blocks={message.responseJson?.blocks ?? []} />
    </div>
  )
}

function App() {
  const layoutRef = useRef<HTMLDivElement | null>(null)
  const messagesEndRef = useRef<HTMLDivElement | null>(null)
  const [sidebarWidth, setSidebarWidth] = useState(DEFAULT_SIDEBAR_WIDTH)
  const [draftMessage, setDraftMessage] = useState('')
  const [conversations, setConversations] = useState<AdvisorConversation[]>([])
  const [activeConversationId, setActiveConversationId] = useState<string | null>(null)
  const [messages, setMessages] = useState<AdvisorMessage[]>([])
  const [isLoadingConversations, setIsLoadingConversations] = useState(true)
  const [isLoadingMessages, setIsLoadingMessages] = useState(false)
  const [isSendingMessage, setIsSendingMessage] = useState(false)
  const [chatError, setChatError] = useState<string | null>(null)

  useEffect(() => {
    const storedWidth = window.localStorage.getItem(SIDEBAR_STORAGE_KEY)

    if (!storedWidth) {
      return
    }

    const parsedWidth = Number.parseFloat(storedWidth)

    if (Number.isFinite(parsedWidth)) {
      setSidebarWidth(clampSidebarWidth(parsedWidth))
    }
  }, [])

  useEffect(() => {
    window.localStorage.setItem(SIDEBAR_STORAGE_KEY, sidebarWidth.toString())
  }, [sidebarWidth])

  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ block: 'end' })
  }, [messages])

  useEffect(() => {
    void loadConversations()
  }, [])

  function resizeSidebar(clientX: number) {
    const layout = layoutRef.current

    if (!layout) {
      return
    }

    const { left, width } = layout.getBoundingClientRect()

    if (width <= 0) {
      return
    }

    const nextWidth = ((left + width - clientX) / width) * 100
    setSidebarWidth(clampSidebarWidth(nextWidth))
  }

  function handleResizeStart(event: ReactPointerEvent<HTMLButtonElement>) {
    event.preventDefault()

    const pointerId = event.pointerId
    event.currentTarget.setPointerCapture(pointerId)
    resizeSidebar(event.clientX)

    const handlePointerMove = (moveEvent: PointerEvent) => {
      resizeSidebar(moveEvent.clientX)
    }

    const handlePointerUp = () => {
      window.removeEventListener('pointermove', handlePointerMove)
      window.removeEventListener('pointerup', handlePointerUp)
    }

    window.addEventListener('pointermove', handlePointerMove)
    window.addEventListener('pointerup', handlePointerUp)
  }

  function handleDraftChange(event: ChangeEvent<HTMLInputElement>) {
    setDraftMessage(event.target.value)
  }

  async function loadConversations(nextActiveConversationId?: string | null) {
    setIsLoadingConversations(true)

    try {
      const nextConversations = await listAdvisorConversations()
      setConversations(nextConversations)
      setChatError(null)

      const selectedConversationId =
        nextActiveConversationId !== undefined
          ? nextActiveConversationId
          : nextConversations.some((conversation) => conversation.id === activeConversationId)
            ? activeConversationId
            : nextConversations[0]?.id ?? null

      setActiveConversationId(selectedConversationId)

      if (selectedConversationId) {
        await loadConversationMessages(selectedConversationId)
      } else {
        setMessages([])
      }
    } catch (error) {
      setChatError(error instanceof Error ? error.message : 'Failed to load conversations.')
    } finally {
      setIsLoadingConversations(false)
    }
  }

  async function loadConversationMessages(conversationId: string) {
    setIsLoadingMessages(true)

    try {
      const nextMessages = await getAdvisorConversationMessages(conversationId)
      setMessages(nextMessages)
      setChatError(null)
    } catch (error) {
      setChatError(error instanceof Error ? error.message : 'Failed to load conversation messages.')
    } finally {
      setIsLoadingMessages(false)
    }
  }

  async function handleConversationSelect(conversationId: string) {
    setActiveConversationId(conversationId)
    await loadConversationMessages(conversationId)
  }

  function handleNewConversation() {
    setActiveConversationId(null)
    setMessages([])
    setChatError(null)
  }

  async function handleSendMessage(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()

    const trimmedMessage = draftMessage.trim()

    if (!trimmedMessage) {
      return
    }

    setIsSendingMessage(true)

    try {
      const result = await submitAdvisorQuery({
        conversationId: activeConversationId ?? undefined,
        question: trimmedMessage,
      })

      setMessages((currentMessages) => {
        const baseMessages = activeConversationId ? currentMessages : []
        return [...baseMessages, result.userMessage, result.assistantMessage]
      })
      setDraftMessage('')
      setChatError(null)
      await loadConversations(result.conversationId)
    } catch (error) {
      setChatError(error instanceof Error ? error.message : 'Failed to send message.')
    } finally {
      setIsSendingMessage(false)
    }
  }

  return (
    <div className="flex h-screen flex-col overflow-hidden bg-background">
      <div className="shrink-0">
        <AppHeader />
      </div>
      <div
        ref={layoutRef}
        className="mx-auto flex min-h-0 w-full max-w-[1600px] flex-1 flex-col gap-0 overflow-hidden xl:flex-row"
      >
        <div className="min-h-0 min-w-0 flex-1 overflow-y-auto">
          <Routes>
            <Route path="/" element={<Navigate to="/file-upload" replace />} />
            <Route path="/file-upload" element={<FileUploadPage />} />
            <Route path="/transactions" element={<TransactionsPage />} />
            <Route path="/categories" element={<CategoriesPage />} />
            <Route path="/insights" element={<InsightsPage />} />
          </Routes>
        </div>

        <div
          className="flex min-h-0 w-full border-t border-border xl:w-[var(--right-sidebar-width)] xl:shrink-0 xl:border-t-0"
          style={{ '--right-sidebar-width': `${sidebarWidth}%` } as CSSProperties}
        >
          <button
            type="button"
            aria-label="Resize right sidebar"
            className="group hidden h-full w-5 cursor-col-resize items-center justify-center border-l border-border bg-background/80 text-muted-foreground transition-colors hover:bg-muted/30 hover:text-foreground xl:flex"
            onPointerDown={handleResizeStart}
          >
            <GripVertical className="size-4" />
          </button>

            <aside className="flex min-h-0 min-w-0 flex-1 flex-col bg-card backdrop-blur xl:border-l xl:border-border">
              <div className="shrink-0 border-b border-border px-5 py-4">
                <div className="flex items-center gap-2 text-sm font-medium text-foreground">
                  <PanelRight className="size-4 text-primary" />
                  Assistant Chat
                </div>
                <div className="mt-3 flex overflow-x-auto pb-1">
                  <button
                    type="button"
                    onClick={handleNewConversation}
                    className={
                      activeConversationId === null
                        ? 'inline-flex shrink-0 items-center gap-2 border border-primary bg-primary px-4 py-2 text-sm font-medium text-primary-foreground'
                        : 'inline-flex shrink-0 items-center gap-2 border border-border bg-card px-4 py-2 text-sm font-medium text-muted-foreground hover:border-primary/40 hover:text-foreground'
                    }
                  >
                    <MessageSquarePlus className="size-3.5" />
                    New conversation
                  </button>
                  {conversations.map((conversation) => (
                    <button
                      key={conversation.id}
                      type="button"
                      onClick={() => void handleConversationSelect(conversation.id)}
                      className={
                        activeConversationId === conversation.id
                          ? 'shrink-0 border border-primary bg-primary px-4 py-2 text-sm font-medium text-primary-foreground'
                          : 'shrink-0 border border-border bg-card px-4 py-2 text-sm font-medium text-muted-foreground hover:border-primary/40 hover:text-foreground'
                      }
                    >
                      {conversation.title}
                    </button>
                  ))}
                </div>
              </div>

              <div className="flex-1 overflow-y-auto px-5 py-5">
                {chatError ? (
                  <div className="mb-4 flex items-start gap-3 rounded-lg border border-destructive/20 bg-destructive/5 px-4 py-3 text-sm text-foreground">
                    <AlertCircle className="mt-0.5 size-4 text-destructive" />
                    <span>{chatError}</span>
                  </div>
                ) : null}

                {isLoadingConversations || isLoadingMessages ? (
                  <p className="text-sm text-muted-foreground">Loading conversation...</p>
                ) : messages.length === 0 ? (
                  <div className="rounded-2xl border border-dashed border-border bg-background px-4 py-6 text-sm text-muted-foreground">
                    Start a new conversation about your spending, reviews, or financial insights.
                  </div>
                ) : (
                  <div className="space-y-4">
                    {messages.map((message) => (
                      <article key={message.id} className={message.role === 'user' ? 'ml-10' : 'mr-10'}>
                        <div className="mb-1 text-[11px] font-semibold uppercase tracking-[0.18em] text-muted-foreground">
                          {message.role === 'user' ? 'You' : 'AI'}
                        </div>
                        <div
                          className={
                            message.role === 'user'
                              ? 'rounded-2xl rounded-tr-md bg-primary px-4 py-3 text-sm text-primary-foreground'
                              : 'rounded-2xl rounded-tl-md border border-border bg-background px-4 py-3 text-sm text-foreground'
                          }
                        >
                          <ChatMessageContent message={message} />
                        </div>
                      </article>
                    ))}
                    <div ref={messagesEndRef} />
                  </div>
                )}
              </div>

              <form onSubmit={handleSendMessage} className="shrink-0 border-t border-border px-5 py-4">
                <div className="flex items-center gap-2">
                  <Input
                  value={draftMessage}
                    onChange={handleDraftChange}
                    placeholder="Type a message"
                    aria-label="Chat message"
                    className="h-10 bg-background"
                  />
                  <Button type="submit" size="lg" disabled={!draftMessage.trim() || isSendingMessage}>
                    <SendHorizonal className="size-4" />
                    {isSendingMessage ? 'Sending...' : 'Send'}
                  </Button>
                </div>
              </form>
          </aside>
        </div>
      </div>
    </div>
  )
}

export default App
