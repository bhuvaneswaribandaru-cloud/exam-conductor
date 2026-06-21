import type { Question } from '@/types'

export type ExamPhase = 'idle' | 'loading' | 'active' | 'completing' | 'completed' | 'error'

export interface AnsweredQuestion {
  question: Question
  selectedAnswer: string | null
  isCorrect: boolean
  answeredAt: string | null
}

export interface ExamResult {
  attemptId: string
  topicId: string
  topicName: string
  totalQuestions: number
  correctAnswers: number
  wrongAnswers: number
  scorePercentage: number
  timeTakenSeconds: number
  answeredQuestions: AnsweredQuestion[]
  weakSubtopics: string[]
}

export interface ExamSession {
  attemptId: string
  topicId: string
  questions: Question[]
  currentIndex: number
  answers: Record<string, string>
  startedAt: number
}
