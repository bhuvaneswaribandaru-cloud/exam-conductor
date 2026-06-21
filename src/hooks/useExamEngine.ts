import { useState, useCallback, useRef } from 'react'
import { supabase } from '@/supabase/client'
import { questionService } from '@/services/questionService'
import { topicService } from '@/services/topicService'
import { logError } from '@/utils/errorFormatter'
import type { Question } from '@/types'
import type {
  ExamPhase, ExamSession, ExamResult, AnsweredQuestion,
} from '@/features/exam/types/exam.types'

// ─── Answer evaluation ────────────────────────────────────────────────────────

function evaluateAnswer(question: Question, answer: string): boolean {
  const correct = question.correctAnswer.trim()
  const given = answer.trim()

  if (question.questionType === 'multiple_choice' || question.questionType === 'multiple_select') {
    return given.toUpperCase() === correct.toUpperCase()
  }
  if (question.questionType === 'true_false') {
    const normalize = (v: string) => {
      const lv = v.toLowerCase()
      if (['true', 't', 'yes'].includes(lv)) return 'true'
      if (['false', 'f', 'no'].includes(lv)) return 'false'
      return lv
    }
    return normalize(given) === normalize(correct)
  }
  return given.toLowerCase() === correct.toLowerCase()
}

// ─── Shuffle (Fisher-Yates, seeded by Date.now()) ────────────────────────────

function shuffleArray<T>(arr: T[]): T[] {
  const a = [...arr]
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1))
    ;[a[i], a[j]] = [a[j], a[i]]
  }
  return a
}

// ─── Hook ─────────────────────────────────────────────────────────────────────

export interface ExamEngineReturn {
  phase: ExamPhase
  session: ExamSession | null
  currentQuestion: Question | null
  progress: number
  isLastQuestion: boolean
  error: string | null
  startExam: (topicId: string, userId: string) => Promise<void>
  submitAnswer: (answer: string) => void
  nextQuestion: () => void
  previousQuestion: () => void
  completeExam: () => Promise<ExamResult | null>
  abandonExam: () => Promise<void>
}

export function useExamEngine(): ExamEngineReturn {
  const [phase, setPhase] = useState<ExamPhase>('idle')
  const [session, setSession] = useState<ExamSession | null>(null)
  const [error, setError] = useState<string | null>(null)
  const topicNameRef = useRef<string>('')

  const currentQuestion = session
    ? (session.questions[session.currentIndex] ?? null)
    : null

  const progress = session
    ? Math.round((Object.keys(session.answers).length / session.questions.length) * 100)
    : 0

  const isLastQuestion = session
    ? session.currentIndex === session.questions.length - 1
    : false

  const startExam = useCallback(async (topicId: string, userId: string) => {
    setPhase('loading')
    setError(null)

    try {
      const [topic, allQuestions] = await Promise.all([
        topicService.getById(topicId),
        questionService.getQuestionsByTopic(topicId),
      ])

      if (!topic) throw new Error('Topic not found.')
      if (allQuestions.length === 0) throw new Error('This topic has no active questions.')

      topicNameRef.current = topic.name

      const selected = shuffleArray(allQuestions).slice(0, topic.questionsPerAttempt)

      const { count: previousAttempts } = await supabase
        .from('exam_attempts')
        .select('*', { count: 'exact', head: true })
        .eq('user_id', userId)
        .eq('topic_id', topicId)

      const { data: attempt, error: aErr } = await supabase
        .from('exam_attempts')
        .insert({
          user_id: userId,
          topic_id: topicId,
          attempt_number: (previousAttempts ?? 0) + 1,
          total_questions: selected.length,
          correct_answers: 0,
          wrong_answers: 0,
          status: 'completed',
        })
        .select()
        .single()

      if (aErr) throw aErr

      setSession({
        attemptId: attempt.id,
        topicId,
        questions: selected,
        currentIndex: 0,
        answers: {},
        startedAt: Date.now(),
      })
      setPhase('active')
    } catch (err) {
      logError('useExamEngine.startExam', err)
      setError(err instanceof Error ? err.message : 'Failed to start exam. Please try again.')
      setPhase('error')
    }
  }, [])

  const submitAnswer = useCallback((answer: string) => {
    setSession((prev) => {
      if (!prev || !prev.questions[prev.currentIndex]) return prev
      const questionId = prev.questions[prev.currentIndex].id
      return { ...prev, answers: { ...prev.answers, [questionId]: answer } }
    })
  }, [])

  const nextQuestion = useCallback(() => {
    setSession((prev) => {
      if (!prev || prev.currentIndex >= prev.questions.length - 1) return prev
      return { ...prev, currentIndex: prev.currentIndex + 1 }
    })
  }, [])

  const previousQuestion = useCallback(() => {
    setSession((prev) => {
      if (!prev || prev.currentIndex <= 0) return prev
      return { ...prev, currentIndex: prev.currentIndex - 1 }
    })
  }, [])

  const completeExam = useCallback(async (): Promise<ExamResult | null> => {
    if (!session) return null
    setPhase('completing')

    const timeTakenSeconds = Math.round((Date.now() - session.startedAt) / 1000)
    const answeredQuestions: AnsweredQuestion[] = session.questions.map((q) => {
      const selected = session.answers[q.id] ?? null
      return {
        question: q,
        selectedAnswer: selected,
        isCorrect: selected !== null ? evaluateAnswer(q, selected) : false,
        answeredAt: selected !== null ? new Date().toISOString() : null,
      }
    })

    const correctCount = answeredQuestions.filter((a) => a.isCorrect).length
    const wrongCount = answeredQuestions.filter((a) => !a.isCorrect).length
    const scorePercentage = Math.round((correctCount / session.questions.length) * 100)

    try {
      await supabase
        .from('exam_attempts')
        .update({
          ended_at: new Date().toISOString(),
          correct_answers: correctCount,
          wrong_answers: wrongCount,
          score_percentage: scorePercentage,
          time_taken_seconds: timeTakenSeconds,
          status: 'completed',
        })
        .eq('id', session.attemptId)

      const answerRows = answeredQuestions.map((a, idx) => ({
        attempt_id: session.attemptId,
        question_id: a.question.id,
        selected_answer: a.selectedAnswer,
        correct_answer: a.question.correctAnswer,
        is_correct: a.isCorrect,
        answered_at: a.answeredAt,
        question_order: idx + 1,
      }))
      await supabase.from('attempt_answers').insert(answerRows)

      const wrongBySubtopic = answeredQuestions
        .filter((a) => !a.isCorrect && a.question.subtopicId)
        .map((a) => a.question.subtopicId!)
      const weakSubtopicIds = [...new Set(wrongBySubtopic)]

      setPhase('completed')

      return {
        attemptId: session.attemptId,
        topicId: session.topicId,
        topicName: topicNameRef.current,
        totalQuestions: session.questions.length,
        correctAnswers: correctCount,
        wrongAnswers: wrongCount,
        scorePercentage,
        timeTakenSeconds,
        answeredQuestions,
        weakSubtopics: weakSubtopicIds,
      }
    } catch (err) {
      logError('useExamEngine.completeExam', err)
      setError('Failed to save exam results. Please contact support.')
      setPhase('error')
      return null
    }
  }, [session])

  const abandonExam = useCallback(async () => {
    if (!session) return
    try {
      await supabase
        .from('exam_attempts')
        .update({ status: 'abandoned', ended_at: new Date().toISOString() })
        .eq('id', session.attemptId)
    } catch (err) {
      logError('useExamEngine.abandonExam', err)
    }
    setSession(null)
    setPhase('idle')
  }, [session])

  return { phase, session, currentQuestion, progress, isLastQuestion, error, startExam, submitAnswer, nextQuestion, previousQuestion, completeExam, abandonExam }
}
