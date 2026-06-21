import type { UserRole, QuestionType, AttemptStatus } from '@/supabase/database.types'

export type { UserRole, QuestionType, AttemptStatus }

export interface Profile {
  id: string
  userId: string
  name: string
  email: string
  role: UserRole
  createdAt: string
  updatedAt: string
}

export interface Topic {
  id: string
  name: string
  description: string | null
  displayOrder: number
  isActive: boolean
  questionsPerAttempt: number
  createdAt: string
  updatedAt: string
  createdBy: string | null
}

export interface Subtopic {
  id: string
  topicId: string
  name: string
  description: string | null
  displayOrder: number
  isActive: boolean
  createdAt: string
  updatedAt: string
  createdBy: string | null
}

export interface Question {
  id: string
  topicId: string
  subtopicId: string | null
  questionText: string
  questionType: QuestionType
  correctAnswer: string
  explanation: string | null
  difficulty: string
  displayOrder: number
  isActive: boolean
  createdAt: string
  updatedAt: string
  createdBy: string | null
  options?: QuestionOption[]
}

export interface QuestionOption {
  id: string
  questionId: string
  optionKey: string
  optionText: string
  displayOrder: number
  createdAt: string
}

export type ResourceType = 'video' | 'article' | 'document' | 'practice'

export interface LearningResource {
  id: string
  topicId: string
  subtopicId: string | null
  title: string
  url: string
  resourceType: ResourceType
  description: string | null
  isActive: boolean
  createdAt: string
  updatedAt: string
  createdBy: string | null
}

export interface ExamAttempt {
  id: string
  userId: string
  topicId: string
  startedAt: string
  endedAt: string | null
  attemptNumber: number
  totalQuestions: number
  correctAnswers: number
  wrongAnswers: number
  scorePercentage: number | null
  timeTakenSeconds: number | null
  status: AttemptStatus
  createdAt: string
}

export interface AttemptAnswer {
  id: string
  attemptId: string
  questionId: string
  selectedAnswer: string | null
  correctAnswer: string
  isCorrect: boolean
  answeredAt: string | null
  questionOrder: number
  createdAt: string
}

export interface TopicScore {
  id: string
  attemptId: string
  subtopicId: string
  score: number
  correctAnswers: number
  wrongAnswers: number
  percentage: number
  createdAt: string
}

export interface UserSession {
  id: string
  userId: string
  sessionToken: string
  createdAt: string
  lastActivityAt: string
  isActive: boolean
}
