import Anthropic from '@anthropic-ai/sdk'
import { logError } from '@/utils/errorFormatter'
import type { AIRequestContext, AIResponse, PromptTemplate } from '@/features/ai/types/ai.types'

// This is the ONLY file that imports from @anthropic-ai/sdk.
// All AI calls go through this service.

interface AIServiceConfig {
  model?: string
  maxTokens?: number
}

const DEFAULT_CONFIG: Required<AIServiceConfig> = {
  model: 'claude-sonnet-4-6',
  maxTokens: 1024,
}

function getClient(): Anthropic {
  const apiKey = import.meta.env.VITE_ANTHROPIC_API_KEY as string | undefined
  if (!apiKey) {
    throw new Error('VITE_ANTHROPIC_API_KEY is not configured.')
  }
  return new Anthropic({
    apiKey,
    dangerouslyAllowBrowser: true,
  })
}

async function sendMessage(
  prompt: PromptTemplate,
  context: AIRequestContext,
  config: AIServiceConfig = {}
): Promise<AIResponse> {
  const mergedConfig = { ...DEFAULT_CONFIG, ...config }
  const userMessage = prompt.build(context)

  try {
    const anthropic = getClient()
    const response = await anthropic.messages.create({
      model: mergedConfig.model,
      max_tokens: mergedConfig.maxTokens,
      system: prompt.system,
      messages: [{ role: 'user', content: userMessage }],
    })

    const text = response.content.find((block) => block.type === 'text')
    const message = text?.type === 'text' ? text.text : ''

    return { message }
  } catch (error) {
    logError('aiService.sendMessage', error)
    throw new Error('The AI assistant is temporarily unavailable. Please try again in a moment.', { cause: error })
  }
}

export const aiService = {
  sendMessage,
}
