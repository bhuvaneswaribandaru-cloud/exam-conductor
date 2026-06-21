import { useState, useEffect } from 'react'
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query'
import { useForm, useFieldArray } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import { z } from 'zod'
import {
  Plus, Pencil, Trash2, Search, ToggleLeft, ToggleRight,
  HelpCircle, PlusCircle, XCircle, ChevronDown, ChevronUp,
} from 'lucide-react'
import { motion, AnimatePresence } from 'framer-motion'
import { questionService } from '@/services/questionService'
import { topicService } from '@/services/topicService'
import { subtopicService } from '@/services/subtopicService'
import { useAuth } from '@/features/auth/hooks/useAuth'
import { useToast } from '@/hooks/useToast'
import { useDebounce } from '@/hooks/useDebounce'
import { Button } from '@/components/ui/Button'
import { Input } from '@/components/ui/Input'
import { Textarea } from '@/components/ui/Textarea'
import { FormField } from '@/components/ui/FormField'
import { Badge } from '@/components/ui/Badge'
import { Select } from '@/components/ui/Select'
import { RadioGroup, RadioGroupItem } from '@/components/ui/RadioGroup'
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription, DialogFooter } from '@/components/ui/Dialog'
import { ConfirmationDialog } from '@/components/ui/ConfirmationDialog'
import { SkeletonText } from '@/components/ui/Skeleton'
import { EmptyState } from '@/components/ui/EmptyState'
import { Pagination } from '@/components/ui/Pagination'
import { formatError } from '@/utils/errorFormatter'
import type { Question } from '@/types'

type QuestionType = 'multiple_choice' | 'true_false' | 'short_answer'
type DifficultyLevel = 'easy' | 'medium' | 'hard'

const DIFFICULTY_BADGE: Record<DifficultyLevel, 'success' | 'warning' | 'destructive'> = {
  easy: 'success',
  medium: 'warning',
  hard: 'destructive',
}

const DIFFICULTY_OPTIONS = [
  { value: 'easy', label: 'Easy' },
  { value: 'medium', label: 'Medium' },
  { value: 'hard', label: 'Hard' },
]

const TYPE_OPTIONS = [
  { value: 'multiple_choice', label: 'Multiple Choice' },
  { value: 'true_false', label: 'True / False' },
  { value: 'short_answer', label: 'Short Answer' },
]

const PAGE_SIZE = 15

// ─── Form Schema ──────────────────────────────────────────────────────────────

const optionSchema = z.object({
  optionKey: z.string().min(1),
  optionText: z.string().min(1, 'Option text is required'),
})

const questionSchema = z.object({
  topicId: z.string().min(1, 'Topic is required'),
  subtopicId: z.string().optional(),
  questionText: z.string().min(1, 'Question text is required').max(1000, 'Too long'),
  questionType: z.enum(['multiple_choice', 'true_false', 'short_answer']),
  difficulty: z.enum(['easy', 'medium', 'hard']),
  correctAnswer: z.string().min(1, 'Correct answer is required'),
  explanation: z.string().max(1000, 'Too long').optional(),
  options: z.array(optionSchema).optional(),
}).superRefine((data, ctx) => {
  if (data.questionType === 'multiple_choice') {
    if (!data.options || data.options.length < 2) {
      ctx.addIssue({ code: z.ZodIssueCode.custom, message: 'At least 2 options required', path: ['options'] })
    }
    const keys = (data.options ?? []).map((o) => o.optionKey)
    if (!keys.includes(data.correctAnswer)) {
      ctx.addIssue({ code: z.ZodIssueCode.custom, message: 'Correct answer must match an option key', path: ['correctAnswer'] })
    }
  }
  if (data.questionType === 'true_false') {
    if (data.correctAnswer !== 'true' && data.correctAnswer !== 'false') {
      ctx.addIssue({ code: z.ZodIssueCode.custom, message: 'Must be "true" or "false"', path: ['correctAnswer'] })
    }
  }
})

type QuestionFormData = z.infer<typeof questionSchema>

// ─── Question Form Dialog ─────────────────────────────────────────────────────

interface QuestionDialogProps {
  open: boolean
  onClose: () => void
  question?: Question | null
  onSaved: () => void
  userId: string
}

function QuestionDialog({ open, onClose, question, onSaved, userId }: QuestionDialogProps) {
  const toast = useToast()
  const queryClient = useQueryClient()
  const isEditing = !!question

  const { data: topics = [] } = useQuery({ queryKey: ['topics'], queryFn: () => topicService.getAll() })

  const defaultOptions = question?.options?.map((o) => ({ optionKey: o.optionKey, optionText: o.optionText })) ?? [
    { optionKey: 'A', optionText: '' },
    { optionKey: 'B', optionText: '' },
    { optionKey: 'C', optionText: '' },
    { optionKey: 'D', optionText: '' },
  ]

  const {
    register,
    handleSubmit,
    reset,
    setValue,
    watch,
    control,
    formState: { errors, isSubmitting, isDirty },
  } = useForm<QuestionFormData>({
    resolver: zodResolver(questionSchema),
    defaultValues: question
      ? {
          topicId: question.topicId,
          subtopicId: question.subtopicId ?? '',
          questionText: question.questionText,
          questionType: question.questionType as QuestionType,
          difficulty: question.difficulty as DifficultyLevel,
          correctAnswer: question.correctAnswer,
          explanation: question.explanation ?? '',
          options: defaultOptions,
        }
      : {
          topicId: '',
          subtopicId: '',
          questionText: '',
          questionType: 'multiple_choice',
          difficulty: 'medium',
          correctAnswer: '',
          explanation: '',
          options: defaultOptions,
        },
  })

  const { fields: optionFields, append, remove } = useFieldArray({ control, name: 'options' })

  const selectedTopicId = watch('topicId')
  const questionType = watch('questionType')
  const options = watch('options') ?? []

  const { data: subtopics = [] } = useQuery({
    queryKey: ['subtopics', selectedTopicId],
    queryFn: () => subtopicService.getByTopic(selectedTopicId),
    enabled: !!selectedTopicId,
  })

  const topicOptions = topics.map((t) => ({ value: t.id, label: t.name }))
  const subtopicOptions = [{ value: '', label: 'None' }, ...subtopics.map((s) => ({ value: s.id, label: s.name }))]

  const onSubmit = async (data: QuestionFormData) => {
    try {
      const payload = {
        topicId: data.topicId,
        subtopicId: data.subtopicId || null,
        questionText: data.questionText,
        questionType: data.questionType,
        difficulty: data.difficulty,
        correctAnswer: data.correctAnswer,
        explanation: data.explanation || null,
        options: data.questionType === 'multiple_choice' ? (data.options ?? []) : [],
      }
      if (isEditing && question) {
        await questionService.update(question.id, payload)
        toast.success('Question updated')
      } else {
        await questionService.create(payload, userId)
        toast.success('Question created')
      }
      await queryClient.invalidateQueries({ queryKey: ['questions'] })
      reset()
      onSaved()
    } catch (error) {
      toast.error(isEditing ? 'Failed to update question' : 'Failed to create question', formatError(error))
    }
  }

  const handleClose = () => { reset(); onClose() }

  const addOption = () => {
    const keys = ['A', 'B', 'C', 'D', 'E', 'F']
    const nextKey = keys[optionFields.length] ?? String(optionFields.length + 1)
    append({ optionKey: nextKey, optionText: '' })
  }

  const optionsError = errors.options as { message?: string } | undefined

  return (
    <Dialog open={open} onOpenChange={(v) => !v && handleClose()}>
      <DialogContent className="max-w-2xl max-h-[90vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle>{isEditing ? 'Edit Question' : 'Create Question'}</DialogTitle>
          <DialogDescription>
            {isEditing ? 'Update the question details below.' : 'Add a new question to the question bank.'}
          </DialogDescription>
        </DialogHeader>

        <form onSubmit={handleSubmit(onSubmit)} className="space-y-5 mt-2">
          <div className="grid grid-cols-2 gap-4">
            <FormField label="Topic" htmlFor="q-topic" error={errors.topicId?.message} required>
              <Select
                id="q-topic"
                options={topicOptions}
                value={watch('topicId')}
                onChange={(v) => { setValue('topicId', v, { shouldDirty: true }); setValue('subtopicId', '') }}
                placeholder="Select topic"
                error={!!errors.topicId}
              />
            </FormField>
            <FormField label="Subtopic" htmlFor="q-subtopic">
              <Select
                id="q-subtopic"
                options={subtopicOptions}
                value={watch('subtopicId') ?? ''}
                onChange={(v) => setValue('subtopicId', v, { shouldDirty: true })}
                disabled={!selectedTopicId}
              />
            </FormField>
          </div>

          <div className="grid grid-cols-2 gap-4">
            <FormField label="Question type" htmlFor="q-type" error={errors.questionType?.message} required>
              <Select
                id="q-type"
                options={TYPE_OPTIONS}
                value={watch('questionType')}
                onChange={(v) => { setValue('questionType', v as QuestionType, { shouldDirty: true }); setValue('correctAnswer', '') }}
                error={!!errors.questionType}
              />
            </FormField>
            <FormField label="Difficulty" htmlFor="q-diff" error={errors.difficulty?.message} required>
              <Select
                id="q-diff"
                options={DIFFICULTY_OPTIONS}
                value={watch('difficulty')}
                onChange={(v) => setValue('difficulty', v as DifficultyLevel, { shouldDirty: true })}
                error={!!errors.difficulty}
              />
            </FormField>
          </div>

          <FormField label="Question" htmlFor="q-text" error={errors.questionText?.message} required>
            <Textarea
              id="q-text"
              placeholder="Enter the question text..."
              rows={3}
              error={!!errors.questionText}
              {...register('questionText')}
            />
          </FormField>

          {questionType === 'multiple_choice' && (
            <div className="space-y-3">
              <div className="flex items-center justify-between">
                <p className="text-sm font-medium text-(--color-foreground)">Answer options</p>
                {optionFields.length < 6 && (
                  <Button type="button" variant="ghost" size="sm" onClick={addOption}>
                    <PlusCircle className="h-3.5 w-3.5" />
                    Add option
                  </Button>
                )}
              </div>
              {optionsError?.message && (
                <p className="text-xs text-destructive">{optionsError.message}</p>
              )}
              <div className="space-y-2">
                {optionFields.map((field, idx) => (
                  <div key={field.id} className="flex items-center gap-2">
                    <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-muted text-xs font-bold text-muted-foreground shrink-0">
                      {options[idx]?.optionKey ?? String.fromCharCode(65 + idx)}
                    </div>
                    <Input
                      placeholder={`Option ${options[idx]?.optionKey ?? String.fromCharCode(65 + idx)}`}
                      error={!!errors.options?.[idx]?.optionText}
                      {...register(`options.${idx}.optionText`)}
                    />
                    {optionFields.length > 2 && (
                      <Button
                        type="button"
                        variant="ghost"
                        size="icon"
                        onClick={() => remove(idx)}
                        className="shrink-0 text-muted-foreground hover:text-destructive"
                        aria-label={`Remove option ${options[idx]?.optionKey}`}
                      >
                        <XCircle className="h-4 w-4" />
                      </Button>
                    )}
                  </div>
                ))}
              </div>
              <FormField label="Correct answer" htmlFor="q-correct-mc" error={errors.correctAnswer?.message} required>
                <Select
                  id="q-correct-mc"
                  options={options.filter((o) => o.optionText).map((o) => ({
                    value: o.optionKey,
                    label: `${o.optionKey}: ${o.optionText}`,
                  }))}
                  value={watch('correctAnswer')}
                  onChange={(v) => setValue('correctAnswer', v, { shouldDirty: true })}
                  placeholder="Select correct answer"
                  error={!!errors.correctAnswer}
                />
              </FormField>
            </div>
          )}

          {questionType === 'true_false' && (
            <FormField label="Correct answer" error={errors.correctAnswer?.message} required>
              <RadioGroup
                value={watch('correctAnswer')}
                onValueChange={(v) => setValue('correctAnswer', v, { shouldDirty: true })}
                className="flex gap-6"
              >
                <RadioGroupItem value="true" label="True" id="tf-true" />
                <RadioGroupItem value="false" label="False" id="tf-false" />
              </RadioGroup>
            </FormField>
          )}

          {questionType === 'short_answer' && (
            <FormField
              label="Expected answer"
              htmlFor="q-correct-sa"
              error={errors.correctAnswer?.message}
              hint="Exact text the student must match (case-insensitive)"
              required
            >
              <Input
                id="q-correct-sa"
                placeholder="e.g. photosynthesis"
                error={!!errors.correctAnswer}
                {...register('correctAnswer')}
              />
            </FormField>
          )}

          <FormField
            label="Explanation"
            htmlFor="q-explain"
            error={errors.explanation?.message}
            hint="Shown to student after answering"
          >
            <Textarea
              id="q-explain"
              placeholder="Explain why this is the correct answer..."
              rows={2}
              {...register('explanation')}
            />
          </FormField>

          <DialogFooter>
            <Button type="button" variant="outline" onClick={handleClose}>Cancel</Button>
            <Button type="submit" isLoading={isSubmitting} disabled={!isDirty && isEditing}>
              {isEditing ? 'Save changes' : 'Create question'}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  )
}

// ─── Page ─────────────────────────────────────────────────────────────────────

function AdminQuestionsPage() {
  const { profile } = useAuth()
  const toast = useToast()
  const queryClient = useQueryClient()

  const [search, setSearch] = useState('')
  const [filterTopicId, setFilterTopicId] = useState('')
  const [filterDifficulty, setFilterDifficulty] = useState('')
  const [filterType, setFilterType] = useState('')
  const [page, setPage] = useState(1)
  const [dialogOpen, setDialogOpen] = useState(false)
  const [editingQuestion, setEditingQuestion] = useState<Question | null>(null)
  const [deletingQuestion, setDeletingQuestion] = useState<Question | null>(null)
  const [expandedId, setExpandedId] = useState<string | null>(null)

  const debouncedSearch = useDebounce(search, 350)

  const { data: topics = [] } = useQuery({ queryKey: ['topics'], queryFn: () => topicService.getAll() })

  const filters = {
    topicId: filterTopicId || undefined,
    difficulty: (filterDifficulty as DifficultyLevel) || undefined,
    questionType: (filterType as QuestionType) || undefined,
    search: debouncedSearch || undefined,
  }

  const { data, isLoading } = useQuery({
    queryKey: ['questions', filters, page],
    queryFn: () => questionService.list(filters, page, PAGE_SIZE),
  })

  const questions = data?.questions ?? []
  const total = data?.total ?? 0
  const totalPages = Math.ceil(total / PAGE_SIZE)
  const topicMap = Object.fromEntries(topics.map((t) => [t.id, t.name]))

  useEffect(() => { setPage(1) }, [debouncedSearch, filterTopicId, filterDifficulty, filterType])

  const toggleMutation = useMutation({
    mutationFn: ({ id, isActive }: { id: string; isActive: boolean }) => questionService.toggleActive(id, isActive),
    onSuccess: () => { void queryClient.invalidateQueries({ queryKey: ['questions'] }) },
    onError: (err) => { toast.error('Failed to update question', formatError(err)) },
  })

  const deleteMutation = useMutation({
    mutationFn: (id: string) => questionService.delete(id),
    onSuccess: () => {
      toast.success('Question deleted')
      void queryClient.invalidateQueries({ queryKey: ['questions'] })
      setDeletingQuestion(null)
    },
    onError: (err) => { toast.error('Failed to delete question', formatError(err)); setDeletingQuestion(null) },
  })

  const topicFilterOptions = [{ value: '', label: 'All topics' }, ...topics.map((t) => ({ value: t.id, label: t.name }))]
  const difficultyFilterOptions = [{ value: '', label: 'All difficulties' }, ...DIFFICULTY_OPTIONS]
  const typeFilterOptions = [{ value: '', label: 'All types' }, ...TYPE_OPTIONS]

  const openCreate = () => { setEditingQuestion(null); setDialogOpen(true) }
  const openEdit = (q: Question) => { setEditingQuestion(q); setDialogOpen(true) }

  return (
    <motion.div
      initial={{ opacity: 0, y: 12 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.3 }}
      className="space-y-6"
    >
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold text-(--color-foreground)">Question Bank</h1>
          <p className="mt-1 text-sm text-muted-foreground">
            {total > 0 ? `${total} question${total !== 1 ? 's' : ''} total` : 'Manage exam questions'}
          </p>
        </div>
        <Button onClick={openCreate} className="shrink-0">
          <Plus className="h-4 w-4" />
          New question
        </Button>
      </div>

      <div className="flex flex-wrap gap-3">
        <div className="relative flex-1 min-w-48">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" aria-hidden="true" />
          <Input
            placeholder="Search questions..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className="pl-9"
          />
        </div>
        <div className="w-44">
          <Select options={topicFilterOptions} value={filterTopicId} onChange={setFilterTopicId} aria-label="Filter by topic" />
        </div>
        <div className="w-36">
          <Select options={difficultyFilterOptions} value={filterDifficulty} onChange={setFilterDifficulty} aria-label="Filter by difficulty" />
        </div>
        <div className="w-44">
          <Select options={typeFilterOptions} value={filterType} onChange={setFilterType} aria-label="Filter by type" />
        </div>
      </div>

      {isLoading ? (
        <div className="space-y-3">
          {Array.from({ length: 6 }).map((_, i) => (
            <div key={i} className="rounded-xl border border-(--color-border) bg-(--color-card) p-4">
              <SkeletonText lines={2} />
            </div>
          ))}
        </div>
      ) : questions.length === 0 ? (
        <EmptyState
          icon={<HelpCircle className="h-7 w-7" />}
          title={search || filterTopicId || filterDifficulty || filterType ? 'No questions match your filters' : 'No questions yet'}
          description={
            search || filterTopicId || filterDifficulty || filterType
              ? 'Try adjusting your search or filters.'
              : 'Create your first question or import from Excel.'
          }
          action={!search && !filterTopicId && !filterDifficulty && !filterType
            ? { label: 'Create question', onClick: openCreate }
            : undefined}
        />
      ) : (
        <div className="space-y-2">
          {questions.map((q) => {
            const isExpanded = expandedId === q.id
            return (
              <div
                key={q.id}
                className="rounded-xl border border-(--color-border) bg-(--color-card) overflow-hidden transition-shadow hover:shadow-md"
              >
                <div className="flex items-start gap-3 p-4">
                  <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-primary-50 mt-0.5">
                    <HelpCircle className="h-4 w-4 text-(--color-primary)" aria-hidden="true" />
                  </div>

                  <div className="flex-1 min-w-0">
                    <p className="text-sm font-medium text-(--color-foreground) line-clamp-2">{q.questionText}</p>
                    <div className="mt-1.5 flex flex-wrap items-center gap-2 text-xs text-muted-foreground">
                      <span>{topicMap[q.topicId] ?? 'Unknown topic'}</span>
                      <span aria-hidden="true">·</span>
                      <Badge variant={DIFFICULTY_BADGE[q.difficulty as DifficultyLevel]} className="text-[10px]">
                        {q.difficulty}
                      </Badge>
                      <Badge variant="secondary" className="text-[10px]">
                        {TYPE_OPTIONS.find((t) => t.value === q.questionType)?.label ?? q.questionType}
                      </Badge>
                      {!q.isActive && <Badge variant="secondary" className="text-[10px]">Inactive</Badge>}
                    </div>
                  </div>

                  <div className="flex items-center gap-1 shrink-0">
                    <Button
                      variant="ghost"
                      size="icon"
                      onClick={() => setExpandedId(isExpanded ? null : q.id)}
                      aria-label={isExpanded ? 'Collapse' : 'Expand'}
                      className="h-7 w-7"
                    >
                      {isExpanded ? <ChevronUp className="h-3.5 w-3.5" /> : <ChevronDown className="h-3.5 w-3.5" />}
                    </Button>
                    <Button
                      variant="ghost"
                      size="icon"
                      onClick={() => toggleMutation.mutate({ id: q.id, isActive: !q.isActive })}
                      aria-label={q.isActive ? 'Deactivate' : 'Activate'}
                      className="h-7 w-7"
                    >
                      {q.isActive
                        ? <ToggleRight className="h-4 w-4 text-success" />
                        : <ToggleLeft className="h-4 w-4 text-muted-foreground" />}
                    </Button>
                    <Button variant="ghost" size="icon" onClick={() => openEdit(q)} aria-label="Edit" className="h-7 w-7">
                      <Pencil className="h-3.5 w-3.5" />
                    </Button>
                    <Button
                      variant="ghost"
                      size="icon"
                      onClick={() => setDeletingQuestion(q)}
                      aria-label="Delete"
                      className="h-7 w-7 text-muted-foreground hover:text-destructive"
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                    </Button>
                  </div>
                </div>

                <AnimatePresence>
                  {isExpanded && (
                    <motion.div
                      initial={{ height: 0, opacity: 0 }}
                      animate={{ height: 'auto', opacity: 1 }}
                      exit={{ height: 0, opacity: 0 }}
                      transition={{ duration: 0.2 }}
                      className="overflow-hidden"
                    >
                      <div className="border-t border-(--color-border) bg-muted/30 p-4 space-y-3">
                        {q.options && q.options.length > 0 && (
                          <div className="space-y-1.5">
                            <p className="text-xs font-semibold text-muted-foreground uppercase tracking-wide">Options</p>
                            {q.options.map((o) => (
                              <div
                                key={o.id}
                                className={`flex items-center gap-2 rounded-lg px-3 py-1.5 text-sm ${
                                  o.optionKey === q.correctAnswer
                                    ? 'bg-success/10 text-success font-medium'
                                    : 'text-(--color-foreground)'
                                }`}
                              >
                                <span className="font-bold w-5">{o.optionKey}.</span>
                                <span>{o.optionText}</span>
                                {o.optionKey === q.correctAnswer && (
                                  <Badge variant="success" className="ml-auto text-[10px]">Correct</Badge>
                                )}
                              </div>
                            ))}
                          </div>
                        )}

                        {q.questionType !== 'multiple_choice' && (
                          <div>
                            <p className="text-xs font-semibold text-muted-foreground uppercase tracking-wide mb-1">Correct answer</p>
                            <span className="text-sm font-medium text-success">{q.correctAnswer}</span>
                          </div>
                        )}

                        {q.explanation && (
                          <div>
                            <p className="text-xs font-semibold text-muted-foreground uppercase tracking-wide mb-1">Explanation</p>
                            <p className="text-sm text-(--color-foreground)">{q.explanation}</p>
                          </div>
                        )}
                      </div>
                    </motion.div>
                  )}
                </AnimatePresence>
              </div>
            )
          })}
        </div>
      )}

      {totalPages > 1 && (
        <div className="flex items-center justify-between">
          <p className="text-sm text-muted-foreground">
            Showing {(page - 1) * PAGE_SIZE + 1}–{Math.min(page * PAGE_SIZE, total)} of {total}
          </p>
          <Pagination currentPage={page} totalPages={totalPages} onPageChange={setPage} />
        </div>
      )}

      <QuestionDialog
        open={dialogOpen}
        onClose={() => setDialogOpen(false)}
        question={editingQuestion}
        onSaved={() => setDialogOpen(false)}
        userId={profile?.userId ?? ''}
      />

      <ConfirmationDialog
        open={!!deletingQuestion}
        onClose={() => setDeletingQuestion(null)}
        onConfirm={() => deletingQuestion && deleteMutation.mutate(deletingQuestion.id)}
        title="Delete question"
        description="Are you sure you want to permanently delete this question? This action cannot be undone."
        confirmLabel="Delete question"
        isLoading={deleteMutation.isPending}
      />
    </motion.div>
  )
}

export { AdminQuestionsPage }
