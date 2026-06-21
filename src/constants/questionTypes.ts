import type { QuestionType } from '@/types'

export const QUESTION_TYPES = {
  MULTIPLE_CHOICE: 'multiple_choice' as QuestionType,
  FILL_BLANK: 'fill_blank' as QuestionType,
  TRUE_FALSE: 'true_false' as QuestionType,
  MULTIPLE_SELECT: 'multiple_select' as QuestionType,
  SHORT_ANSWER: 'short_answer' as QuestionType,
} as const

export const QUESTION_TYPE_LABELS: Record<QuestionType, string> = {
  multiple_choice: 'Multiple Choice',
  fill_blank: 'Fill in the Blank',
  true_false: 'True / False',
  multiple_select: 'Multiple Select',
  short_answer: 'Short Answer',
}

export const QUESTION_TYPES_WITH_OPTIONS: QuestionType[] = [
  'multiple_choice',
  'true_false',
  'multiple_select',
]
