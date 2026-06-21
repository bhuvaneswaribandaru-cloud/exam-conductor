import { useState, useEffect, useCallback } from 'react'
import { useQuery } from '@tanstack/react-query'
import { motion, AnimatePresence } from 'framer-motion'
import {
  BookOpen, ChevronRight, ChevronLeft, CheckCircle2,
  AlertCircle, Trophy, RotateCcw, Clock,
} from 'lucide-react'
import { useAuth } from '@/features/auth/hooks/useAuth'
import { topicService } from '@/services/topicService'
import { resourceService } from '@/services/resourceService'
import { useExamEngine } from '@/hooks/useExamEngine'
import { useAIChat } from '@/features/ai/hooks/useAIChat'
import { ChatContainer } from '@/features/ai/components/ChatContainer'
import {
  questionPresentationPrompt,
  questionFeedbackPrompt,
  examCompletionPrompt,
  resourceRecommendationPrompt,
  midExamEncouragementPrompt,
} from '@/features/ai/prompts'
import { Button } from '@/components/ui/Button'
import { Progress } from '@/components/ui/Progress'
import { Badge } from '@/components/ui/Badge'
import { Card } from '@/components/ui/Card'
import { Skeleton } from '@/components/ui/Skeleton'
import { QUESTION_TYPE_LABELS } from '@/constants/questionTypes'
import type { Topic, Question } from '@/types'
import type { ExamResult } from '@/features/exam/types/exam.types'

// ─── Topic selection ──────────────────────────────────────────────────────────

function TopicCard({ topic, onStart }: { topic: Topic; onStart: (topic: Topic) => void }) {
  return (
    <motion.button
      whileHover={{ scale: 1.01 }}
      whileTap={{ scale: 0.99 }}
      onClick={() => onStart(topic)}
      className="w-full rounded-2xl border border-(--color-border) bg-(--color-card) p-6 text-left shadow-sm hover:border-(--color-primary) hover:shadow-md transition-all"
    >
      <div className="flex items-start gap-4">
        <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-primary-50">
          <BookOpen className="h-5 w-5 text-(--color-primary)" />
        </div>
        <div className="flex-1 min-w-0">
          <div className="flex flex-wrap items-center gap-2">
            <h3 className="font-semibold text-(--color-foreground)">{topic.name}</h3>
            <Badge variant="secondary" className="text-xs">{topic.questionsPerAttempt} questions</Badge>
          </div>
          {topic.description && (
            <p className="mt-1 text-sm text-muted-foreground line-clamp-2">{topic.description}</p>
          )}
        </div>
        <ChevronRight className="h-5 w-5 shrink-0 text-muted-foreground" />
      </div>
    </motion.button>
  )
}

function TopicSelectionScreen({ onTopicStart }: { onTopicStart: (topic: Topic) => void }) {
  const { data: topics = [], isLoading } = useQuery({
    queryKey: ['topics', 'active'],
    queryFn: () => topicService.getActive(),
  })

  return (
    <motion.div
      initial={{ opacity: 0, y: 12 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.3 }}
      className="max-w-2xl mx-auto space-y-6"
    >
      <div className="text-center">
        <h1 className="text-2xl font-bold text-(--color-foreground)">Choose a topic to practice</h1>
        <p className="mt-2 text-sm text-muted-foreground">
          Your AI study assistant will guide you through questions and give feedback as you go.
        </p>
      </div>

      {isLoading ? (
        <div className="space-y-3">
          {Array.from({ length: 4 }).map((_, i) => (
            <Skeleton key={i} className="h-24 w-full rounded-2xl" />
          ))}
        </div>
      ) : topics.length === 0 ? (
        <div className="rounded-2xl border border-(--color-border) bg-(--color-card) p-12 text-center">
          <BookOpen className="mx-auto h-10 w-10 text-muted-foreground mb-3" />
          <p className="font-medium text-(--color-foreground)">No topics available</p>
          <p className="mt-1 text-sm text-muted-foreground">Ask your administrator to add exam topics.</p>
        </div>
      ) : (
        <div className="space-y-3">
          {topics.map((topic) => (
            <TopicCard key={topic.id} topic={topic} onStart={onTopicStart} />
          ))}
        </div>
      )}
    </motion.div>
  )
}

// ─── Answer options ───────────────────────────────────────────────────────────

function AnswerOptions({
  question,
  selectedAnswer,
  onSelect,
  disabled,
}: {
  question: Question
  selectedAnswer: string | null
  onSelect: (answer: string) => void
  disabled: boolean
}) {
  if (question.questionType === 'multiple_choice' || question.questionType === 'multiple_select') {
    const options = question.options ?? []
    if (options.length === 0) return null
    return (
      <div className="grid gap-2">
        {options.map((opt) => (
          <button
            key={opt.optionKey}
            onClick={() => !disabled && onSelect(opt.optionKey)}
            disabled={disabled}
            className={[
              'flex items-start gap-3 rounded-xl border p-4 text-left text-sm transition-all',
              selectedAnswer === opt.optionKey
                ? 'border-(--color-primary) bg-primary-50 text-(--color-foreground)'
                : 'border-(--color-border) bg-(--color-card) hover:border-(--color-primary) hover:bg-primary-50',
              disabled ? 'cursor-default' : 'cursor-pointer',
            ].join(' ')}
          >
            <span className={[
              'flex h-6 w-6 shrink-0 items-center justify-center rounded-full text-xs font-bold',
              selectedAnswer === opt.optionKey
                ? 'bg-(--color-primary) text-primary-foreground'
                : 'bg-muted text-muted-foreground',
            ].join(' ')}>
              {opt.optionKey}
            </span>
            <span className="text-(--color-foreground)">{opt.optionText}</span>
          </button>
        ))}
      </div>
    )
  }

  if (question.questionType === 'true_false') {
    return (
      <div className="grid grid-cols-2 gap-3">
        {['true', 'false'].map((val) => (
          <button
            key={val}
            onClick={() => !disabled && onSelect(val)}
            disabled={disabled}
            className={[
              'rounded-xl border p-4 text-center font-medium capitalize transition-all',
              selectedAnswer === val
                ? 'border-(--color-primary) bg-primary-50 text-(--color-primary)'
                : 'border-(--color-border) bg-(--color-card) hover:border-(--color-primary)',
              disabled ? 'cursor-default' : 'cursor-pointer',
            ].join(' ')}
          >
            {val === 'true' ? 'True' : 'False'}
          </button>
        ))}
      </div>
    )
  }

  if (question.questionType === 'short_answer' || question.questionType === 'fill_blank') {
    return (
      <input
        type="text"
        value={selectedAnswer ?? ''}
        onChange={(e) => onSelect(e.target.value)}
        disabled={disabled}
        placeholder="Type your answer here…"
        className="w-full rounded-xl border border-(--color-border) bg-(--color-background) px-4 py-3 text-sm text-(--color-foreground) placeholder:text-muted-foreground focus:border-(--color-primary) focus:outline-none transition-colors"
      />
    )
  }

  return null
}

// ─── Active exam screen ───────────────────────────────────────────────────────

function ActiveExamScreen({
  onComplete,
  onAbandon,
}: {
  onComplete: (result: ExamResult) => void
  onAbandon: () => void
}) {
  const { profile } = useAuth()
  const chat = useAIChat(profile?.userId ?? '')
  const engine = useExamEngine()
  const [pendingAnswer, setPendingAnswer] = useState<string | null>(null)
  const [answerSubmitted, setAnswerSubmitted] = useState(false)
  const [isCompleting, setIsCompleting] = useState(false)

  const userId = profile?.userId ?? ''

  const { session, currentQuestion, progress, isLastQuestion, phase } = engine

  const currentIndex = session?.currentIndex ?? 0
  const totalQuestions = session?.questions.length ?? 0
  const questionNumber = currentIndex + 1

  const isHalfway = totalQuestions > 0 && questionNumber === Math.floor(totalQuestions / 2) + 1

  const handleAnswerSelect = (answer: string) => {
    if (answerSubmitted) return
    setPendingAnswer(answer)
  }

  const submitAnswer = useCallback(async () => {
    if (!pendingAnswer || !currentQuestion || answerSubmitted) return
    engine.submitAnswer(pendingAnswer)
    setAnswerSubmitted(true)

    await chat.sendPrompt(questionFeedbackPrompt, {
      userId,
      questionText: currentQuestion.questionText,
      userAnswer: pendingAnswer,
      correctAnswer: currentQuestion.correctAnswer,
      wasCorrect: pendingAnswer.toUpperCase().trim() === currentQuestion.correctAnswer.toUpperCase().trim(),
      explanation: currentQuestion.explanation ?? undefined,
    })
  }, [pendingAnswer, currentQuestion, answerSubmitted, engine, chat, userId])

  const advanceQuestion = useCallback(async () => {
    if (!session) return
    setPendingAnswer(null)
    setAnswerSubmitted(false)

    if (isLastQuestion) {
      setIsCompleting(true)
      const result = await engine.completeExam()
      if (result) {
        const resources = await resourceService.getByTopic(result.topicId)
        await chat.sendPrompt(examCompletionPrompt, {
          userId,
          topicName: result.topicName,
          examScore: result.scorePercentage,
          weakAreas: result.weakSubtopics,
          resources: resources.slice(0, 3).map((r) => r.title),
        })
        if (resources.length > 0) {
          await chat.sendPrompt(resourceRecommendationPrompt, {
            userId,
            topicName: result.topicName,
            resources: resources.map((r) => r.title),
          })
        }
        onComplete(result)
      }
      setIsCompleting(false)
      return
    }

    engine.nextQuestion()

    if (isHalfway) {
      await chat.sendPrompt(midExamEncouragementPrompt, { userId, questionNumber, totalQuestions })
    }
  }, [session, isLastQuestion, isHalfway, engine, chat, userId, questionNumber, totalQuestions, onComplete])

  // Present the current question via AI on mount + index change
  const lastPresentedIndex = useState<number>(-1)
  const lastIdx = lastPresentedIndex[0]
  const setLastIdx = lastPresentedIndex[1]

  useEffect(() => {
    if (!currentQuestion || currentIndex === lastIdx || phase !== 'active') return
    setLastIdx(currentIndex)

    const options = (currentQuestion.options ?? []).map((o) => `${o.optionKey}: ${o.optionText}`)
    void chat.sendPrompt(questionPresentationPrompt, {
      userId,
      questionText: currentQuestion.questionText,
      questionOptions: options,
      questionNumber: currentIndex + 1,
      totalQuestions: session?.questions.length ?? 0,
    })
  }, [currentIndex, currentQuestion, phase]) // eslint-disable-line react-hooks/exhaustive-deps

  const currentSelectedAnswer = session?.answers[currentQuestion?.id ?? ''] ?? pendingAnswer

  return (
    <div className="flex h-full flex-col gap-4">
      {/* Progress bar */}
      <div className="flex items-center gap-3">
        <span className="text-xs text-muted-foreground shrink-0">
          {questionNumber} / {totalQuestions}
        </span>
        <Progress value={progress} size="sm" color="primary" className="flex-1" />
        <span className="text-xs font-medium text-(--color-foreground) shrink-0">{progress}%</span>
      </div>

      {/* Main content */}
      <div className="flex flex-1 flex-col gap-4 lg:flex-row overflow-hidden">
        {/* Question area */}
        <div className="flex flex-1 flex-col gap-4 lg:max-w-lg">
          <AnimatePresence mode="wait">
            {currentQuestion && (
              <motion.div
                key={currentIndex}
                initial={{ opacity: 0, x: 20 }}
                animate={{ opacity: 1, x: 0 }}
                exit={{ opacity: 0, x: -20 }}
                transition={{ duration: 0.25 }}
                className="space-y-4"
              >
                <Card className="p-5 space-y-4">
                  <div className="flex items-start gap-3">
                    <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-(--color-primary) text-primary-foreground text-sm font-bold">
                      {questionNumber}
                    </span>
                    <div className="flex-1">
                      <div className="flex flex-wrap gap-1.5 mb-2">
                        <Badge variant="secondary" className="text-xs">
                          {QUESTION_TYPE_LABELS[currentQuestion.questionType]}
                        </Badge>
                        <Badge variant="secondary" className="text-xs capitalize">
                          {currentQuestion.difficulty}
                        </Badge>
                      </div>
                      <p className="text-base font-medium text-(--color-foreground) leading-relaxed">
                        {currentQuestion.questionText}
                      </p>
                    </div>
                  </div>
                </Card>

                <AnswerOptions
                  question={currentQuestion}
                  selectedAnswer={currentSelectedAnswer ?? null}
                  onSelect={handleAnswerSelect}
                  disabled={answerSubmitted}
                />
              </motion.div>
            )}
          </AnimatePresence>

          {/* Controls */}
          <div className="flex items-center justify-between mt-auto pt-2">
            <Button
              variant="ghost"
              onClick={onAbandon}
              className="text-muted-foreground hover:text-destructive"
            >
              Exit exam
            </Button>
            <div className="flex gap-2">
              {currentIndex > 0 && !answerSubmitted && (
                <Button variant="outline" onClick={engine.previousQuestion}>
                  <ChevronLeft className="h-4 w-4" />
                  Back
                </Button>
              )}
              {!answerSubmitted ? (
                <Button
                  onClick={submitAnswer}
                  disabled={!pendingAnswer}
                >
                  Submit answer
                  <ChevronRight className="h-4 w-4" />
                </Button>
              ) : (
                <Button onClick={advanceQuestion} isLoading={isCompleting}>
                  {isLastQuestion ? 'Finish exam' : 'Next question'}
                  {!isLastQuestion && <ChevronRight className="h-4 w-4" />}
                </Button>
              )}
            </div>
          </div>
        </div>

        {/* AI chat panel */}
        <div className="flex h-64 flex-col rounded-2xl border border-(--color-border) bg-(--color-card) lg:h-auto lg:w-80 overflow-hidden">
          <div className="flex items-center gap-2 border-b border-(--color-border) px-4 py-3">
            <div className="h-2 w-2 rounded-full bg-success" />
            <span className="text-sm font-medium text-(--color-foreground)">AI Study Assistant</span>
          </div>
          <ChatContainer
            messages={chat.messages}
            isLoading={chat.isLoading}
            allowInput={false}
            className="flex-1"
          />
        </div>
      </div>
    </div>
  )
}

// ─── Results screen ───────────────────────────────────────────────────────────

function ResultsScreen({
  result,
  onRetry,
  onNewTopic,
}: {
  result: ExamResult
  onRetry: () => void
  onNewTopic: () => void
}) {
  const scoreColor = result.scorePercentage >= 70 ? 'text-success' : result.scorePercentage >= 50 ? 'text-warning' : 'text-destructive'
  const minutes = Math.floor(result.timeTakenSeconds / 60)
  const seconds = result.timeTakenSeconds % 60

  return (
    <motion.div
      initial={{ opacity: 0, y: 12 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.3 }}
      className="max-w-2xl mx-auto space-y-6"
    >
      {/* Score header */}
      <div className="rounded-2xl border border-(--color-border) bg-(--color-card) p-8 text-center">
        <div className="flex h-16 w-16 items-center justify-center rounded-full bg-primary-50 mx-auto mb-4">
          <Trophy className="h-8 w-8 text-(--color-primary)" />
        </div>
        <h2 className="text-2xl font-bold text-(--color-foreground)">Exam complete!</h2>
        <p className="mt-1 text-muted-foreground">{result.topicName}</p>
        <div className={`mt-4 text-5xl font-bold ${scoreColor}`}>
          {result.scorePercentage}%
        </div>
        <p className="mt-2 text-sm text-muted-foreground">
          {result.correctAnswers} of {result.totalQuestions} questions correct
        </p>

        <div className="mt-6 flex justify-center gap-6 text-sm text-muted-foreground">
          <div className="flex items-center gap-1.5">
            <CheckCircle2 className="h-4 w-4 text-success" />
            <span>{result.correctAnswers} correct</span>
          </div>
          <div className="flex items-center gap-1.5">
            <AlertCircle className="h-4 w-4 text-destructive" />
            <span>{result.wrongAnswers} incorrect</span>
          </div>
          <div className="flex items-center gap-1.5">
            <Clock className="h-4 w-4 text-muted-foreground" />
            <span>{minutes}m {seconds}s</span>
          </div>
        </div>
      </div>

      {/* Per-question review */}
      <div className="space-y-2">
        <h3 className="font-semibold text-(--color-foreground)">Question review</h3>
        <div className="space-y-2 max-h-80 overflow-y-auto pr-1">
          {result.answeredQuestions.map((aq, idx) => (
            <div
              key={aq.question.id}
              className={[
                'flex items-start gap-3 rounded-xl border p-4',
                aq.isCorrect ? 'border-success/20 bg-success/5' : 'border-destructive/20 bg-destructive/5',
              ].join(' ')}
            >
              <div className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full text-xs font-bold bg-muted text-muted-foreground">
                {idx + 1}
              </div>
              <div className="flex-1 min-w-0">
                <p className="text-sm font-medium text-(--color-foreground) line-clamp-1">
                  {aq.question.questionText}
                </p>
                <div className="mt-1 flex flex-wrap gap-2 text-xs text-muted-foreground">
                  <span>Your answer: <strong>{aq.selectedAnswer ?? 'Not answered'}</strong></span>
                  {!aq.isCorrect && <span>Correct: <strong>{aq.question.correctAnswer}</strong></span>}
                </div>
              </div>
              {aq.isCorrect
                ? <CheckCircle2 className="h-4 w-4 text-success shrink-0" />
                : <AlertCircle className="h-4 w-4 text-destructive shrink-0" />}
            </div>
          ))}
        </div>
      </div>

      {/* Actions */}
      <div className="flex gap-3">
        <Button variant="outline" onClick={onRetry} className="flex-1">
          <RotateCcw className="h-4 w-4" />
          Try again
        </Button>
        <Button onClick={onNewTopic} className="flex-1">
          Choose another topic
        </Button>
      </div>
    </motion.div>
  )
}

// ─── Page ─────────────────────────────────────────────────────────────────────

type PagePhase = 'topic-selection' | 'starting' | 'active' | 'results'

function ExamPage() {
  const { profile } = useAuth()
  const [pagePhase, setPagePhase] = useState<PagePhase>('topic-selection')
  const [selectedTopic, setSelectedTopic] = useState<Topic | null>(null)
  const [examResult, setExamResult] = useState<ExamResult | null>(null)

  const engine = useExamEngine()

  const handleTopicStart = useCallback(async (topic: Topic) => {
    if (!profile?.userId) return
    setSelectedTopic(topic)
    setPagePhase('starting')
    await engine.startExam(topic.id, profile.userId)
    setPagePhase('active')
  }, [profile?.userId, engine])

  const handleComplete = useCallback((result: ExamResult) => {
    setExamResult(result)
    setPagePhase('results')
  }, [])

  const handleAbandon = useCallback(async () => {
    await engine.abandonExam()
    setPagePhase('topic-selection')
    setSelectedTopic(null)
  }, [engine])

  const handleRetry = useCallback(async () => {
    if (!selectedTopic || !profile?.userId) return
    setPagePhase('starting')
    await engine.startExam(selectedTopic.id, profile.userId)
    setPagePhase('active')
  }, [selectedTopic, profile?.userId, engine])

  const handleNewTopic = useCallback(() => {
    setSelectedTopic(null)
    setExamResult(null)
    setPagePhase('topic-selection')
  }, [])

  if (engine.phase === 'error') {
    return (
      <div className="flex flex-col items-center gap-4 py-16 text-center max-w-md mx-auto">
        <AlertCircle className="h-10 w-10 text-destructive" />
        <div>
          <p className="font-semibold text-(--color-foreground)">{engine.error}</p>
        </div>
        <Button onClick={handleNewTopic}>Choose another topic</Button>
      </div>
    )
  }

  return (
    <div className="h-full">
      <AnimatePresence mode="wait">
        {(pagePhase === 'topic-selection' || pagePhase === 'starting') && (
          <motion.div key="topic-selection" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}>
            {pagePhase === 'starting' ? (
              <div className="flex flex-col items-center gap-4 py-16 text-center">
                <div className="h-10 w-10 rounded-full border-4 border-(--color-primary) border-t-transparent animate-spin" />
                <p className="text-muted-foreground">Preparing your {selectedTopic?.name ?? ''} session…</p>
              </div>
            ) : (
              <TopicSelectionScreen onTopicStart={handleTopicStart} />
            )}
          </motion.div>
        )}

        {pagePhase === 'active' && (
          <motion.div key="active" className="h-full" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}>
            <ActiveExamScreen onComplete={handleComplete} onAbandon={handleAbandon} />
          </motion.div>
        )}

        {pagePhase === 'results' && examResult && (
          <motion.div key="results" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}>
            <ResultsScreen result={examResult} onRetry={handleRetry} onNewTopic={handleNewTopic} />
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  )
}

export { ExamPage }
