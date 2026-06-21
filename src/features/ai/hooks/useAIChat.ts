import { useState, useCallback } from 'react'
import { v4 as uuid } from 'uuid'
import { aiService } from '@/services/aiService'
import type { ChatMessage, PromptTemplate, AIRequestContext } from '../types/ai.types'

export interface UseAIChatReturn {
  messages: ChatMessage[]
  isLoading: boolean
  error: string | null
  sendMessage: (text: string, context?: AIRequestContext) => Promise<void>
  sendPrompt: (prompt: PromptTemplate, context: AIRequestContext) => Promise<void>
  addAssistantMessage: (text: string) => void
  clearError: () => void
  reset: () => void
}

export function useAIChat(userId: string): UseAIChatReturn {
  const [messages, setMessages] = useState<ChatMessage[]>([])
  const [isLoading, setIsLoading] = useState(false)
  const [error, setError] = useState<string | null>(null)

  const addMessage = useCallback((role: 'user' | 'assistant', content: string): ChatMessage => {
    const msg: ChatMessage = { id: uuid(), role, content, timestamp: new Date().toISOString() }
    setMessages((prev) => [...prev, msg])
    return msg
  }, [])

  const addAssistantMessage = useCallback((text: string) => {
    addMessage('assistant', text)
  }, [addMessage])

  const sendPrompt = useCallback(async (
    prompt: PromptTemplate,
    context: AIRequestContext,
  ) => {
    setIsLoading(true)
    setError(null)
    try {
      const response = await aiService.sendMessage(prompt, { ...context, userId })
      addMessage('assistant', response.message)
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'AI assistant unavailable.'
      setError(msg)
      addMessage('assistant', msg)
    } finally {
      setIsLoading(false)
    }
  }, [userId, addMessage])

  const sendMessage = useCallback(async (
    text: string,
    _context?: AIRequestContext,
  ) => {
    addMessage('user', text)
    setIsLoading(true)
    setError(null)
    try {
      const response = await aiService.sendMessage(
        {
          system: 'You are a friendly AI study assistant. Answer the student\'s question briefly and helpfully.',
          build: () => text,
        },
        { userId },
      )
      addMessage('assistant', response.message)
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'AI assistant unavailable.'
      setError(msg)
      addMessage('assistant', msg)
    } finally {
      setIsLoading(false)
    }
  }, [userId, addMessage])

  const clearError = useCallback(() => setError(null), [])
  const reset = useCallback(() => {
    setMessages([])
    setError(null)
    setIsLoading(false)
  }, [])

  return { messages, isLoading, error, sendMessage, sendPrompt, addAssistantMessage, clearError, reset }
}
