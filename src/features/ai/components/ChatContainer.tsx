import { useEffect, useRef, useState } from 'react'
import { AnimatePresence, motion } from 'framer-motion'
import { Send, Loader2, Bot } from 'lucide-react'
import { ChatBubble } from './ChatBubble'
import type { ChatMessage } from '../types/ai.types'

interface ChatContainerProps {
  messages: ChatMessage[]
  isLoading: boolean
  onSendMessage?: (text: string) => void
  placeholder?: string
  allowInput?: boolean
  className?: string
}

export function ChatContainer({
  messages,
  isLoading,
  onSendMessage,
  placeholder = 'Type a message…',
  allowInput = true,
  className = '',
}: ChatContainerProps) {
  const [input, setInput] = useState('')
  const bottomRef = useRef<HTMLDivElement>(null)
  const inputRef = useRef<HTMLInputElement>(null)

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: 'smooth' })
  }, [messages, isLoading])

  const handleSend = () => {
    const text = input.trim()
    if (!text || isLoading || !onSendMessage) return
    onSendMessage(text)
    setInput('')
    inputRef.current?.focus()
  }

  const handleKeyDown = (e: React.KeyboardEvent<HTMLInputElement>) => {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault()
      handleSend()
    }
  }

  return (
    <div className={['flex flex-col h-full', className].join(' ')}>
      {/* Messages */}
      <div className="flex-1 overflow-y-auto space-y-4 p-4">
        {messages.length === 0 && !isLoading && (
          <div className="flex flex-col items-center gap-3 py-12 text-center">
            <div className="flex h-12 w-12 items-center justify-center rounded-full bg-primary-50">
              <Bot className="h-6 w-6 text-(--color-primary)" />
            </div>
            <p className="text-sm text-muted-foreground">Your AI study assistant is ready.</p>
          </div>
        )}

        <AnimatePresence initial={false}>
          {messages.map((msg) => (
            <ChatBubble key={msg.id} message={msg} />
          ))}
        </AnimatePresence>

        {/* Typing indicator */}
        {isLoading && (
          <motion.div
            initial={{ opacity: 0, y: 8 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0 }}
            className="flex gap-3"
          >
            <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-primary-50">
              <Bot className="h-4 w-4 text-(--color-primary)" />
            </div>
            <div className="flex items-center gap-1.5 rounded-2xl rounded-tl-sm bg-(--color-card) border border-(--color-border) px-4 py-3">
              {[0, 150, 300].map((delay) => (
                <motion.span
                  key={delay}
                  animate={{ opacity: [0.3, 1, 0.3] }}
                  transition={{ repeat: Infinity, duration: 1.2, delay: delay / 1000 }}
                  className="block h-1.5 w-1.5 rounded-full bg-muted-foreground"
                />
              ))}
            </div>
          </motion.div>
        )}

        <div ref={bottomRef} />
      </div>

      {/* Input */}
      {allowInput && onSendMessage && (
        <div className="border-t border-(--color-border) p-3">
          <div className="flex items-center gap-2 rounded-xl border border-(--color-border) bg-(--color-background) px-3 py-1.5 focus-within:border-(--color-primary) transition-colors">
            <input
              ref={inputRef}
              type="text"
              value={input}
              onChange={(e) => setInput(e.target.value)}
              onKeyDown={handleKeyDown}
              placeholder={placeholder}
              disabled={isLoading}
              className="flex-1 bg-transparent text-sm text-(--color-foreground) placeholder:text-muted-foreground outline-none disabled:opacity-50"
              aria-label="Chat message"
            />
            <button
              onClick={handleSend}
              disabled={!input.trim() || isLoading}
              aria-label="Send message"
              className="flex h-7 w-7 shrink-0 items-center justify-center rounded-lg bg-(--color-primary) text-primary-foreground transition-opacity disabled:opacity-40"
            >
              {isLoading ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : <Send className="h-3.5 w-3.5" />}
            </button>
          </div>
        </div>
      )}
    </div>
  )
}
