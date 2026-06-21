import { useState } from 'react'
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query'
import { useForm } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import { z } from 'zod'
import {
  Plus,
  Pencil,
  Trash2,
  BookOpen,
  Search,
  ToggleLeft,
  ToggleRight,
  HelpCircle,
} from 'lucide-react'
import { motion } from 'framer-motion'
import { topicService } from '@/services/topicService'
import { useAuth } from '@/features/auth/hooks/useAuth'
import { useToast } from '@/hooks/useToast'
import { useDebounce } from '@/hooks/useDebounce'
import { Button } from '@/components/ui/Button'
import { Input } from '@/components/ui/Input'
import { Textarea } from '@/components/ui/Textarea'
import { FormField } from '@/components/ui/FormField'
import { Badge } from '@/components/ui/Badge'
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription, DialogFooter } from '@/components/ui/Dialog'
import { ConfirmationDialog } from '@/components/ui/ConfirmationDialog'
import { Skeleton, SkeletonText } from '@/components/ui/Skeleton'
import { EmptyState } from '@/components/ui/EmptyState'
import { formatError } from '@/utils/errorFormatter'
import type { Topic } from '@/types'

// ─── Validation ───────────────────────────────────────────────────────────────

const topicSchema = z.object({
  name: z.string().min(1, 'Topic name is required').max(100, 'Name too long'),
  description: z.string().max(500, 'Description too long').optional(),
  questionsPerAttempt: z
    .number({ error: 'Must be a number' })
    .int()
    .min(1, 'At least 1 question')
    .max(100, 'Maximum 100 questions'),
})

type TopicFormData = z.infer<typeof topicSchema>

// ─── Topic Form Dialog ────────────────────────────────────────────────────────

interface TopicDialogProps {
  open: boolean
  onClose: () => void
  topic?: Topic | null
  onSaved: () => void
  userId: string
}

function TopicDialog({ open, onClose, topic, onSaved, userId }: TopicDialogProps) {
  const toast = useToast()
  const queryClient = useQueryClient()
  const isEditing = !!topic

  const {
    register,
    handleSubmit,
    reset,
    formState: { errors, isSubmitting, isDirty },
  } = useForm<TopicFormData>({
    resolver: zodResolver(topicSchema),
    defaultValues: topic
      ? { name: topic.name, description: topic.description ?? '', questionsPerAttempt: topic.questionsPerAttempt }
      : { name: '', description: '', questionsPerAttempt: 10 },
  })

  const onSubmit = async (data: TopicFormData) => {
    try {
      if (isEditing && topic) {
        await topicService.update(topic.id, {
          name: data.name,
          description: data.description || null,
          questionsPerAttempt: data.questionsPerAttempt,
        })
        toast.success('Topic updated successfully')
      } else {
        await topicService.create(
          { name: data.name, description: data.description || null, questionsPerAttempt: data.questionsPerAttempt },
          userId
        )
        toast.success('Topic created successfully')
      }
      await queryClient.invalidateQueries({ queryKey: ['topics'] })
      reset()
      onSaved()
    } catch (error) {
      toast.error(isEditing ? 'Failed to update topic' : 'Failed to create topic', formatError(error))
    }
  }

  const handleClose = () => {
    reset()
    onClose()
  }

  return (
    <Dialog open={open} onOpenChange={(v) => !v && handleClose()}>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>{isEditing ? 'Edit Topic' : 'Create Topic'}</DialogTitle>
          <DialogDescription>
            {isEditing
              ? 'Update the topic details below.'
              : 'Add a new exam topic to the question bank.'}
          </DialogDescription>
        </DialogHeader>

        <form onSubmit={handleSubmit(onSubmit)} className="space-y-4 mt-2">
          <FormField label="Topic name" htmlFor="topic-name" error={errors.name?.message} required>
            <Input
              id="topic-name"
              placeholder="e.g. Data Structures"
              error={!!errors.name}
              {...register('name')}
            />
          </FormField>

          <FormField label="Description" htmlFor="topic-desc" error={errors.description?.message}>
            <Textarea
              id="topic-desc"
              placeholder="Brief description of this topic (optional)"
              rows={3}
              {...register('description')}
            />
          </FormField>

          <FormField
            label="Questions per attempt"
            htmlFor="topic-qpa"
            error={errors.questionsPerAttempt?.message}
            hint="How many questions to show per exam session"
            required
          >
            <Input
              id="topic-qpa"
              type="number"
              min={1}
              max={100}
              error={!!errors.questionsPerAttempt}
              {...register('questionsPerAttempt', { valueAsNumber: true })}
            />
          </FormField>

          <DialogFooter>
            <Button type="button" variant="outline" onClick={handleClose}>Cancel</Button>
            <Button type="submit" isLoading={isSubmitting} disabled={!isDirty && isEditing}>
              {isEditing ? 'Save changes' : 'Create topic'}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  )
}

// ─── Page ─────────────────────────────────────────────────────────────────────

function AdminTopicsPage() {
  const { profile } = useAuth()
  const toast = useToast()
  const queryClient = useQueryClient()

  const [search, setSearch] = useState('')
  const [dialogOpen, setDialogOpen] = useState(false)
  const [editingTopic, setEditingTopic] = useState<Topic | null>(null)
  const [deletingTopic, setDeletingTopic] = useState<Topic | null>(null)

  const debouncedSearch = useDebounce(search, 250)

  const { data: topics = [], isLoading } = useQuery({
    queryKey: ['topics'],
    queryFn: () => topicService.getAll(),
  })

  const toggleMutation = useMutation({
    mutationFn: ({ id, isActive }: { id: string; isActive: boolean }) =>
      topicService.toggleActive(id, isActive),
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: ['topics'] })
    },
    onError: (err) => {
      toast.error('Failed to update topic', formatError(err))
    },
  })

  const deleteMutation = useMutation({
    mutationFn: (id: string) => topicService.delete(id),
    onSuccess: () => {
      toast.success('Topic deleted')
      void queryClient.invalidateQueries({ queryKey: ['topics'] })
      setDeletingTopic(null)
    },
    onError: (err) => {
      toast.error('Failed to delete topic', formatError(err))
      setDeletingTopic(null)
    },
  })

  const filtered = topics.filter((t) =>
    t.name.toLowerCase().includes(debouncedSearch.toLowerCase()) ||
    (t.description ?? '').toLowerCase().includes(debouncedSearch.toLowerCase())
  )

  const openCreate = () => { setEditingTopic(null); setDialogOpen(true) }
  const openEdit = (topic: Topic) => { setEditingTopic(topic); setDialogOpen(true) }

  return (
    <motion.div
      initial={{ opacity: 0, y: 12 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.3 }}
      className="space-y-6"
    >
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold text-(--color-foreground)">Topics</h1>
          <p className="mt-1 text-sm text-muted-foreground">
            Manage exam topics. Each topic defines a set of questions for a learning session.
          </p>
        </div>
        <Button onClick={openCreate} className="shrink-0">
          <Plus className="h-4 w-4" />
          New topic
        </Button>
      </div>

      {/* Search */}
      <div className="relative max-w-sm">
        <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" aria-hidden="true" />
        <Input
          placeholder="Search topics..."
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          className="pl-9"
          aria-label="Search topics"
        />
      </div>

      {/* Topics list */}
      {isLoading ? (
        <div className="space-y-3">
          {Array.from({ length: 5 }).map((_, i) => (
            <div key={i} className="flex items-center gap-4 rounded-xl border border-(--color-border) bg-(--color-card) p-4">
              <Skeleton className="h-10 w-10 rounded-lg" />
              <div className="flex-1">
                <SkeletonText lines={2} />
              </div>
            </div>
          ))}
        </div>
      ) : filtered.length === 0 ? (
        <EmptyState
          icon={<BookOpen className="h-7 w-7" />}
          title={search ? 'No topics found' : 'No topics yet'}
          description={
            search
              ? `No topics match "${search}". Try a different search.`
              : 'Create your first exam topic to get started.'
          }
          action={!search ? { label: 'Create topic', onClick: openCreate } : undefined}
        />
      ) : (
        <div className="space-y-2">
          {filtered.map((topic) => (
            <motion.div
              key={topic.id}
              layout
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              className="flex items-start gap-4 rounded-xl border border-(--color-border) bg-(--color-card) p-4 transition-shadow hover:shadow-md"
            >
              {/* Icon */}
              <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg bg-primary-50">
                <BookOpen className="h-5 w-5 text-(--color-primary)" aria-hidden="true" />
              </div>

              {/* Info */}
              <div className="flex-1 min-w-0">
                <div className="flex flex-wrap items-center gap-2">
                  <span className="font-semibold text-(--color-foreground) truncate">{topic.name}</span>
                  <Badge variant={topic.isActive ? 'success' : 'secondary'}>
                    {topic.isActive ? 'Active' : 'Inactive'}
                  </Badge>
                </div>
                {topic.description && (
                  <p className="mt-0.5 text-sm text-muted-foreground line-clamp-1">
                    {topic.description}
                  </p>
                )}
                <div className="mt-1.5 flex items-center gap-4 text-xs text-muted-foreground">
                  <span className="flex items-center gap-1">
                    <HelpCircle className="h-3 w-3" aria-hidden="true" />
                    {topic.questionsPerAttempt} questions/attempt
                  </span>
                </div>
              </div>

              {/* Actions */}
              <div className="flex items-center gap-1 shrink-0">
                <Button
                  variant="ghost"
                  size="icon"
                  onClick={() => toggleMutation.mutate({ id: topic.id, isActive: !topic.isActive })}
                  aria-label={topic.isActive ? 'Deactivate topic' : 'Activate topic'}
                  title={topic.isActive ? 'Deactivate' : 'Activate'}
                >
                  {topic.isActive ? (
                    <ToggleRight className="h-4 w-4 text-success" />
                  ) : (
                    <ToggleLeft className="h-4 w-4 text-muted-foreground" />
                  )}
                </Button>
                <Button
                  variant="ghost"
                  size="icon"
                  onClick={() => openEdit(topic)}
                  aria-label={`Edit ${topic.name}`}
                >
                  <Pencil className="h-4 w-4" />
                </Button>
                <Button
                  variant="ghost"
                  size="icon"
                  onClick={() => setDeletingTopic(topic)}
                  aria-label={`Delete ${topic.name}`}
                  className="text-muted-foreground hover:text-destructive"
                >
                  <Trash2 className="h-4 w-4" />
                </Button>
              </div>
            </motion.div>
          ))}
        </div>
      )}

      {/* Create / Edit dialog */}
      <TopicDialog
        open={dialogOpen}
        onClose={() => setDialogOpen(false)}
        topic={editingTopic}
        onSaved={() => setDialogOpen(false)}
        userId={profile?.userId ?? ''}
      />

      {/* Delete confirmation */}
      <ConfirmationDialog
        open={!!deletingTopic}
        onClose={() => setDeletingTopic(null)}
        onConfirm={() => deletingTopic && deleteMutation.mutate(deletingTopic.id)}
        title="Delete topic"
        description={`Are you sure you want to delete "${deletingTopic?.name}"? This will also delete all associated subtopics and learning resources. Questions in this topic will be unaffected but will need reassignment.`}
        confirmLabel="Delete topic"
        isLoading={deleteMutation.isPending}
      />
    </motion.div>
  )
}

export { AdminTopicsPage }
