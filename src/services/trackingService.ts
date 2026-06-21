import { supabase } from '@/supabase/client'
import { logError } from '@/utils/errorFormatter'
import type { ExamAttempt, AttemptAnswer } from '@/types'

// Phase 2: Full tracking implementation.
export const trackingService = {
  async createAttempt(
    userId: string,
    topicId: string,
    totalQuestions: number
  ): Promise<ExamAttempt | null> {
    // Calculate attempt number for this user+topic combination
    const { count } = await supabase
      .from('exam_attempts')
      .select('*', { count: 'exact', head: true })
      .eq('user_id', userId)
      .eq('topic_id', topicId)

    const attemptNumber = (count ?? 0) + 1

    const { data, error } = await supabase
      .from('exam_attempts')
      .insert({
        user_id: userId,
        topic_id: topicId,
        attempt_number: attemptNumber,
        total_questions: totalQuestions,
        status: 'completed',
      })
      .select()
      .single()

    if (error) {
      logError('trackingService.createAttempt', error)
      return null
    }

    return {
      id: data.id,
      userId: data.user_id,
      topicId: data.topic_id,
      startedAt: data.started_at,
      endedAt: data.ended_at,
      attemptNumber: data.attempt_number,
      totalQuestions: data.total_questions,
      correctAnswers: data.correct_answers,
      wrongAnswers: data.wrong_answers,
      scorePercentage: data.score_percentage,
      timeTakenSeconds: data.time_taken_seconds,
      status: data.status,
      createdAt: data.created_at,
    }
  },

  async recordAnswer(answer: Omit<AttemptAnswer, 'id' | 'createdAt'>): Promise<void> {
    const { error } = await supabase.from('attempt_answers').insert({
      attempt_id: answer.attemptId,
      question_id: answer.questionId,
      selected_answer: answer.selectedAnswer,
      correct_answer: answer.correctAnswer,
      is_correct: answer.isCorrect,
      answered_at: answer.answeredAt,
      question_order: answer.questionOrder,
    })

    if (error) {
      logError('trackingService.recordAnswer', error)
    }
  },

  async finalizeAttempt(
    attemptId: string,
    correctAnswers: number,
    wrongAnswers: number,
    timeTakenSeconds: number
  ): Promise<void> {
    const scorePercentage =
      correctAnswers + wrongAnswers > 0
        ? (correctAnswers / (correctAnswers + wrongAnswers)) * 100
        : 0

    const { error } = await supabase
      .from('exam_attempts')
      .update({
        ended_at: new Date().toISOString(),
        correct_answers: correctAnswers,
        wrong_answers: wrongAnswers,
        score_percentage: parseFloat(scorePercentage.toFixed(2)),
        time_taken_seconds: timeTakenSeconds,
        status: 'completed',
      })
      .eq('id', attemptId)

    if (error) {
      logError('trackingService.finalizeAttempt', error)
    }
  },
}
