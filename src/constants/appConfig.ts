export const APP_CONFIG = {
  name: 'AI Exam Conductor',
  description: 'Intelligent exam preparation powered by AI',
  version: '1.0.0',
  defaultQuestionsPerAttempt: 10,
  sessionTimeoutMinutes: 60,
  searchDebounceMs: 300,
  toastDurationMs: 4000,
  maxFileUploadMb: 10,
} as const

export const PASSWORD_RULES = {
  minLength: 8,
  requireUppercase: true,
  requireLowercase: true,
  requireNumber: true,
  requireSpecial: false,
} as const
