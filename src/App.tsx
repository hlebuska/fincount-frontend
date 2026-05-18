import {
  useEffect,
  useRef,
  useState,
  type ChangeEvent,
  type CSSProperties,
  type FormEvent,
  type PointerEvent as ReactPointerEvent,
} from 'react'
import { GripVertical, PanelRight, SendHorizonal } from 'lucide-react'
import { Navigate, Route, Routes } from 'react-router-dom'

import AppHeader from './components/app-header'
import { Button } from './components/ui/button'
import { Input } from './components/ui/input'
import CategoriesPage from './pages/categories'
import FileUploadPage from './pages/file-upload'
import InsightsPage from './pages/insights'
import TransactionsPage from './pages/transactions'

const MIN_SIDEBAR_WIDTH = 20
const MAX_SIDEBAR_WIDTH = 35
const DEFAULT_SIDEBAR_WIDTH = 26
const SIDEBAR_STORAGE_KEY = 'fincount-right-sidebar-width'

type ChatMessage = {
  id: string
  role: 'user' | 'ai'
  text: string
}

const initialMessages: ChatMessage[] = [
  {
    id: 'ai-1',
    role: 'ai',
    text: 'Hello. I stay mounted outside the router, so this chat persists while you move between pages.',
  },
  {
    id: 'user-1',
    role: 'user',
    text: 'Show me a mock chat in the right sidebar.',
  },
  {
    id: 'ai-2',
    role: 'ai',
    text: 'Done. Type a message and I will add mock user and AI responses here.',
  },
]

const mockReplies = [
  'Mock AI reply: I can stay visible while you review transactions, categories, or insights.',
  'Mock AI reply: This sidebar is fixed in the app shell and scrolls inside its own container.',
  'Mock AI reply: You can wire this panel to a real backend later without moving it out of the layout.',
  'Mock AI reply: The current implementation keeps chat state local so route changes do not reset the thread.',
]

function clampSidebarWidth(width: number) {
  return Math.min(MAX_SIDEBAR_WIDTH, Math.max(MIN_SIDEBAR_WIDTH, width))
}

function App() {
  const layoutRef = useRef<HTMLDivElement | null>(null)
  const messagesEndRef = useRef<HTMLDivElement | null>(null)
  const [sidebarWidth, setSidebarWidth] = useState(DEFAULT_SIDEBAR_WIDTH)
  const [draftMessage, setDraftMessage] = useState('')
  const [messages, setMessages] = useState<ChatMessage[]>(initialMessages)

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

  function handleSendMessage(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()

    const trimmedMessage = draftMessage.trim()

    if (!trimmedMessage) {
      return
    }

    const timestamp = Date.now()

    const userMessage: ChatMessage = {
      id: `user-${timestamp}`,
      role: 'user',
      text: trimmedMessage,
    }

    const aiMessage: ChatMessage = {
      id: `ai-${timestamp + 1}`,
      role: 'ai',
      text: mockReplies[messages.length % mockReplies.length],
    }

    setMessages((currentMessages) => [...currentMessages, userMessage, aiMessage])
    setDraftMessage('')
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
            </div>

            <div className="flex-1 overflow-y-auto px-5 py-5">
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
                      {message.text}
                    </div>
                  </article>
                ))}
                <div ref={messagesEndRef} />
              </div>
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
                <Button type="submit" size="lg" disabled={!draftMessage.trim()}>
                  <SendHorizonal className="size-4" />
                  Send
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
