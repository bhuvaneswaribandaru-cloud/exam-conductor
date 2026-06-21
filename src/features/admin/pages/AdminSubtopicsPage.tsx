import { useState } from 'react'
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query'
import { useForm } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import { z } from 'zod'
import { Plus, Pencil, Trash2, Layers, Search, ToggleLeft, ToggleRight } from 'lucide-react'
import { motion } from 'framer-motion'
import { subtopicService } from '@/services/subtopicService'
import { topicService } from '@/services/topicService'
import { useAuth } from '@/features/auth/hooks/useAuth'
import { useToast } from '@/hooks/useToast'
import { useDebounce } from '@/hooks/useDebounce'
import { Button } from '@/components/ui/Button'
import { Input } from '@/components/ui/Input'
import { Textarea } from '@/components/ui/Textarea'
import { FormField } from '@/components/ui/FormField'
import { Badge } from '@/components/ui/Badge'
import { Select } from '@/components/ui/Select'
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription, DialogFooter } from '@/components/ui/Dialog'
import { ConfirmationDialog } from '@/components/ui/ConfirmationDialog'
import { Skeleton, SkeletonText } from '@/components/ui/Skeleton'
import { EmptyState } from '@/components/ui/EmptyState'
import { formatError } from '@/utils/errorFormatter'
import type { Subtopic } from '@/types'

const subtopicSchema = z.object({
  topicId: z.string().min(1, 'Topic is required'),
  name: z.string().min(1, 'Subtopic name is required').max(100, 'Name too long'),
  description: z.string().max(500, 'Description too long').optional(),
})

type SubtopicFormData = z.infer<typeof subtopicSchema>

interface SubtopicDialogProps {
  open: boolean
  onClose: () => void
  subtopic?: Subtopic | null
  onSaved: () => void
  userId: string
  defaultTopicId?: string
}

function SubtopicDialog({ open, onClose, subtopic, onSaved, userId, defaultTopicId }: SubtopicDialogProps) {
  const toast = useToast()
  const queryClient = useQueryClient()
  const isEditing = !!subtopic

  const { data: topics = [] } = useQuery({
    queryKey: ['topics'],
    queryFn: () => topicService.getAll(),
  })

  const topicOptions = topics.map((t) => ({ value: t.id, label: t.name }))

  const {
    register,
    handleSubmit,
    reset,
    setValue,
    watch,
    formState: { errors, isSubmitting, isDirty },
  } = useForm<SubtopicFormData>({
    resolver: zodResolver(subtopicSchema),
    defaultValues: subtopic
      ? { topicId: subtopic.topicId, name: subtopic.name, description: subtopic.description ?? '' }
      : { topicId: defaultTopicId ?? '', name: '', description: '' },
  })

  const selectedTopicId = watch('topicId')

  const onSubmit = async (data: SubtopicFormData) => {
    try {
      if (isEditing && subtopic) {
        await subtopicService.update(subtopic.id, {
          topicId: data.topicId,
          name: data.name,
          description: data.description || null,
        })
        toast.success('Subtopic updated successfully')
      } else {
        await subtopicService.create(
          { topicId: data.topicId, name: data.name, description: data.description || null },
          userId
        )
        toast.success('Subtopic created successfully')
      }
      await queryClient.invalidateQueries({ queryKey: ['subtopics'] })
      reset()
      onSaved()
    } catch (error) {
      toast.error(isEditing ? 'Failed to update subtopic' : 'Failed to create subtopic', formatError(error))
    }
  }

  const handleClose = () => { reset(); onClose() }

  return (
    <Dialog open={open} onOpenChange={(v) => !v && handleClose()}>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>{isEditing ? 'Edit Subtopic' : 'Create Subtopic'}</DialogTitle>
          <DialogDescription>
            {isEditing ? 'Update the subtopic details below.' : 'Add a new subtopic under a topic.'}
          </DialogDescription>
        </DialogHeader>

        <form onSubmit={handleSubmit(onSubmit)} className="space-y-4 mt-2">
          <FormField label="Topic" htmlFor="sub-topic" error={errors.topicId?.message} required>
            <Select
              id="sub-topic"
              options={topicOptions}
              value={selectedTopicId}
              onChange={(v) => setValue('topicId', v, { shouldDirty: true })}
              placeholder="Select a topic"
              error={!!errors.topicId}
            />
          </FormField>

          <FormField label="Subtopic name" htmlFor="sub-name" error={errors.name?.message} required>
            <Input
              id="sub-name"
              placeholder="e.g. Binary Trees"
              error={!!errors.name}
              {...register('name')}
            />
          </FormField>

          <FormField label="Description" htmlFor="sub-desc" error={errors.description?.message}>
            <Textarea
              id="sub-desc"
              placeholder="Brief description of this subtopic (optional)"
              rows={3}
              {...register('description')}
            />
          </FormField>

          <DialogFooter>
            <Button type="button" variant="outline" onClick={handleClose}>Cancel</Button>
            <Button type="submit" isLoading={isSubmitting} disabled={!isDirty && isEditing}>
              {isEditing ? 'Save changes' : 'Create subtopic'}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  )
}

function AdminSubtopicsPage() {
  const { profile } = useAuth()
  const toast = useToast()
  const queryClient = useQueryClient()

  const [search, setSearch] = useState('')
  const [filterTopicId, setFilterTopicId] = useState('')
  const [dialogOpen, setDialogOpen] = useState(false)
  const [editingSubtopic, setEditingSubtopic] = useState<Subtopic | null>(null)
  const [deletingSubtopic, setDeletingSubtopic] = useState<Subtopic | null>(null)

  const debouncedSearch = useDebounce(search, 250)

  const { data: topics = [] } = useQuery({
    queryKey: ['topics'],
    queryFn: () => topicService.getAll(),
  })

  const { data: subtopics = [], isLoading } = useQuery({
    queryKey: ['subtopics'],
    queryFn: () => subtopicService.getAll(),
  })

  const topicMap = Object.fromEntries(topics.map((t) => [t.id, t.name]))
  const topicFilterOptions = [
    { value: '', label: 'All topics' },
    ...topics.map((t) => ({ value: t.id, label: t.name })),
  ]

  const toggleMutation = useMutation({
    mutationFn: ({ id, isActive }: { id: string; isActive: boolean }) =>
      subtopicService.toggleActive(id, isActive),
    onSuccess: () => { void queryClient.invalidateQueries({ queryKey: ['subtopics'] }) },
    onError: (err) => { toast.error('Failed to update subtopic', formatError(err)) },
  })

  const deleteMutation = useMutation({
    mutationFn: (id: string) => subtopicService.delete(id),
    onSuccess: () => {
      toast.success('Subtopic deleted')
      void queryClient.invalidateQueries({ queryKey: ['subtopics'] })
      setDeletingSubtopic(null)
    },
    onError: (err) => {
      toast.error('Failed to delete subtopic', formatError(err))
      setDeletingSubtopic(null)
    },
  })

  const filtered = subtopics.filter((s) => {
    const matchSearch =
      s.name.toLowerCase().includes(debouncedSearch.toLowerCase()) ||
      (s.description ?? '').toLowerCase().includes(debouncedSearch.toLowerCase())
    const matchTopic = !filterTopicId || s.topicId === filterTopicId
    return matchSearch && matchTopic
  })

  const openCreate = () => { setEditingSubtopic(null); setDialogOpen(true) }
  const openEdit = (s: Subtopic) => { setEditingSubtopic(s); setDialogOpen(true) }

  return (
    <motion.div
      initial={{ opacity: 0, y: 12 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.3 }}
      className="space-y-6"
    >
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold text-(--color-foreground)">Subtopics</h1>
          <p className="mt-1 text-sm text-muted-foreground">
            Manage subtopics within each exam topic.
          </p>
        </div>
        <Button onClick={openCreate} className="shrink-0">
          <Plus className="h-4 w-4" />
          New subtopic
        </Button>
      </div>

      <div className="flex flex-col sm:flex-row gap-3 max-w-2xl">
        <div className="relative flex-1">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" aria-hidden="true" />
          <Input
            placeholder="Search subtopics..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className="pl-9"
            aria-label="Search subtopics"
          />
        </div>
        <div className="w-full sm:w-48">
          <Select
            options={topicFilterOptions}
            value={filterTopicId}
            onChange={setFilterTopicId}
            aria-label="Filter by topic"
          />
        </div>
      </div>

      {isLoading ? (
        <div className="space-y-3">
          {Array.from({ length: 5 }).map((_, i) => (
            <div key={i} className="flex items-center gap-4 rounded-xl border border-(--color-border) bg-(--color-card) p-4">
              <Skeleton className="h-10 w-10 rounded-lg" />
              <div className="flex-1"><SkeletonText lines={2} /></div>
            </div>
          ))}
        </div>
      ) : filtered.length === 0 ? (
        <EmptyState
          icon={<Layers className="h-7 w-7" />}
          title={search || filterTopicId ? 'No subtopics found' : 'No subtopics yet'}
          description={
            search || filterTopicId
              ? 'Try adjusting your search or filter.'
              : 'Create your first subtopic to organise exam questions.'
          }
          action={!search && !filterTopicId ? { label: 'Create subtopic', onClick: openCreate } : undefined}
        />
      ) : (
        <div className="space-y-2">
          {filtered.map((sub) => (
            <motion.div
              key={sub.id}
              layout
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              className="flex items-start gap-4 rounded-xl border border-(--color-border) bg-(--color-card) p-4 transition-shadow hover:shadow-md"
            >
              <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg bg-primary-50">
                <Layers className="h-5 w-5 text-(--color-primary)" aria-hidden="true" />
              </div>

              <div className="flex-1 min-w-0">
                <div className="flex flex-wrap items-center gap-2">
                  <span className="font-semibold text-(--color-foreground) truncate">{sub.name}</span>
                  <Badge variant={sub.isActive ? 'success' : 'secondary'}>
                    {sub.isActive ? 'Active' : 'Inactive'}
                  </Badge>
                </div>
                <p className="mt-0.5 text-xs text-muted-foreground">
                  {topicMap[sub.topicId] ?? 'Unknown topic'}
                </p>
                {sub.description && (
                  <p className="mt-0.5 text-sm text-muted-foreground line-clamp-1">{sub.description}</p>
                )}
              </div>

              <div className="flex items-center gap-1 shrink-0">
                <Button
                  variant="ghost"
                  size="icon"
                  onClick={() => toggleMutation.mutate({ id: sub.id, isActive: !sub.isActive })}
                  aria-label={sub.isActive ? 'Deactivate subtopic' : 'Activate subtopic'}
                >
                  {sub.isActive
                    ? <ToggleRight className="h-4 w-4 text-success" />
                    : <ToggleLeft className="h-4 w-4 text-muted-foreground" />}
                </Button>
                <Button variant="ghost" size="icon" onClick={() => openEdit(sub)} aria-label={`Edit ${sub.name}`}>
                  <Pencil className="h-4 w-4" />
                </Button>
                <Button
                  variant="ghost"
                  size="icon"
                  onClick={() => setDeletingSubtopic(sub)}
                  aria-label={`Delete ${sub.name}`}
                  className="text-muted-foreground hover:text-destructive"
                >
                  <Trash2 className="h-4 w-4" />
                </Button>
              </div>
            </motion.div>
          ))}
        </div>
      )}

      <SubtopicDialog
        open={dialogOpen}
        onClose={() => setDialogOpen(false)}
        subtopic={editingSubtopic}
        onSaved={() => setDialogOpen(false)}
        userId={profile?.userId ?? ''}
        defaultTopicId={filterTopicId || undefined}
      />

      <ConfirmationDialog
        open={!!deletingSubtopic}
        onClose={() => setDeletingSubtopic(null)}
        onConfirm={() => deletingSubtopic && deleteMutation.mutate(deletingSubtopic.id)}
        title="Delete subtopic"
        description={`Are you sure you want to delete "${deletingSubtopic?.name}"? Questions tagged with this subtopic will remain but lose their subtopic assignment.`}
        confirmLabel="Delete subtopic"
        isLoading={deleteMutation.isPending}
      />
    </motion.div>
  )
}

export { AdminSubtopicsPage }
