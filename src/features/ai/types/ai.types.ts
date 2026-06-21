export interface ChatMessage {
  id: string
  role: 'user' | 'assistant'
  content: string
  timestamp: string
}

export interface AIRequestContext {
  userId: string
  // Topic context
  topicName?: string
  subtopicName?: string
  availableTopics?: string[]
  // Exam session context
  questionText?: string
  questionOptions?: string[]
  questionNumber?: number
  totalQuestions?: number
  // Per-question feedback context
  userAnswer?: string
  correctAnswer?: string
  wasCorrect?: boolean
  explanation?: string
  // Post-exam context
  examScore?: number
  weakAreas?: string[]
  resources?: string[]
}

export interface AIResponse {
  message: string
  metadata?: Record<string, unknown>
}

export interface PromptTemplate {
  system: string
  build: (context: AIRequestContext) => string
}
