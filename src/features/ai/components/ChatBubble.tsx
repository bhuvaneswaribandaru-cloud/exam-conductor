import { Bot, User } from 'lucide-react'
import { motion } from 'framer-motion'
import type { ChatMessage } from '../types/ai.types'

interface ChatBubbleProps {
  message: ChatMessage
}

function formatTimestamp(iso: string): string {
  return new Date(iso).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })
}

export function ChatBubble({ message }: ChatBubbleProps) {
  const isAssistant = message.role === 'assistant'

  return (
    <motion.div
      initial={{ opacity: 0, y: 8 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.2 }}
      className={['flex gap-3', isAssistant ? 'flex-row' : 'flex-row-reverse'].join(' ')}
    >
      {/* Avatar */}
      <div className={[
        'flex h-8 w-8 shrink-0 items-center justify-center rounded-full',
        isAssistant ? 'bg-primary-50' : 'bg-muted',
      ].join(' ')}>
        {isAssistant
          ? <Bot className="h-4 w-4 text-(--color-primary)" />
          : <User className="h-4 w-4 text-muted-foreground" />}
      </div>

      {/* Bubble */}
      <div className={['max-w-[75%] space-y-1', isAssistant ? 'items-start' : 'items-end'].join(' ')}>
        <div className={[
          'rounded-2xl px-4 py-2.5 text-sm leading-relaxed',
          isAssistant
            ? 'rounded-tl-sm bg-(--color-card) border border-(--color-border) text-(--color-foreground)'
            : 'rounded-tr-sm bg-(--color-primary) text-primary-foreground',
        ].join(' ')}>
          {message.content}
        </div>
        <p className={[
          'text-xs text-muted-foreground px-1',
          isAssistant ? 'text-left' : 'text-right',
        ].join(' ')}>
          {formatTimestamp(message.timestamp)}
        </p>
      </div>
    </motion.div>
  )
}
