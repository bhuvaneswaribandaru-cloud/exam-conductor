import { useState } from 'react'
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query'
import { useForm } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import { z } from 'zod'
import { Plus, Pencil, Trash2, Link2, Search, ToggleLeft, ToggleRight, ExternalLink } from 'lucide-react'
import { motion } from 'framer-motion'
import { resourceService, RESOURCE_TYPE_LABELS } from '@/services/resourceService'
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
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription, DialogFooter } from '@/components/ui/Dialog'
import { ConfirmationDialog } from '@/components/ui/ConfirmationDialog'
import { Skeleton, SkeletonText } from '@/components/ui/Skeleton'
import { EmptyState } from '@/components/ui/EmptyState'
import { formatError } from '@/utils/errorFormatter'
import type { LearningResource } from '@/types'

type ResourceType = 'video' | 'article' | 'document' | 'practice'

const RESOURCE_TYPE_OPTIONS = [
  { value: 'video', label: 'Video' },
  { value: 'article', label: 'Article' },
  { value: 'document', label: 'Document' },
  { value: 'practice', label: 'Practice' },
]

const RESOURCE_TYPE_BADGE: Record<ResourceType, 'default' | 'secondary' | 'success' | 'warning'> = {
  video: 'default',
  article: 'secondary',
  document: 'warning',
  practice: 'success',
}

const resourceSchema = z.object({
  topicId: z.string().min(1, 'Topic is required'),
  subtopicId: z.string().optional(),
  title: z.string().min(1, 'Title is required').max(200, 'Title too long'),
  url: z.string().url('Must be a valid URL'),
  resourceType: z.enum(['video', 'article', 'document', 'practice']),
  description: z.string().max(500, 'Description too long').optional(),
})

type ResourceFormData = z.infer<typeof resourceSchema>

interface ResourceDialogProps {
  open: boolean
  onClose: () => void
  resource?: LearningResource | null
  onSaved: () => void
  userId: string
}

function ResourceDialog({ open, onClose, resource, onSaved, userId }: ResourceDialogProps) {
  const toast = useToast()
  const queryClient = useQueryClient()
  const isEditing = !!resource

  const { data: topics = [] } = useQuery({ queryKey: ['topics'], queryFn: () => topicService.getAll() })

  const {
    register,
    handleSubmit,
    reset,
    setValue,
    watch,
    formState: { errors, isSubmitting, isDirty },
  } = useForm<ResourceFormData>({
    resolver: zodResolver(resourceSchema),
    defaultValues: resource
      ? {
          topicId: resource.topicId,
          subtopicId: resource.subtopicId ?? '',
          title: resource.title,
          url: resource.url,
          resourceType: resource.resourceType,
          description: resource.description ?? '',
        }
      : { topicId: '', subtopicId: '', title: '', url: '', resourceType: 'article', description: '' },
  })

  const selectedTopicId = watch('topicId')

  const { data: subtopics = [] } = useQuery({
    queryKey: ['subtopics', selectedTopicId],
    queryFn: () => subtopicService.getByTopic(selectedTopicId),
    enabled: !!selectedTopicId,
  })

  const topicOptions = topics.map((t) => ({ value: t.id, label: t.name }))
  const subtopicOptions = [
    { value: '', label: 'None (topic-level)' },
    ...subtopics.map((s) => ({ value: s.id, label: s.name })),
  ]

  const onSubmit = async (data: ResourceFormData) => {
    try {
      const payload = {
        topicId: data.topicId,
        subtopicId: data.subtopicId || null,
        title: data.title,
        url: data.url,
        resourceType: data.resourceType,
        description: data.description || null,
      }
      if (isEditing && resource) {
        await resourceService.update(resource.id, payload)
        toast.success('Resource updated successfully')
      } else {
        await resourceService.create(payload, userId)
        toast.success('Resource created successfully')
      }
      await queryClient.invalidateQueries({ queryKey: ['resources'] })
      reset()
      onSaved()
    } catch (error) {
      toast.error(isEditing ? 'Failed to update resource' : 'Failed to create resource', formatError(error))
    }
  }

  const handleClose = () => { reset(); onClose() }

  return (
    <Dialog open={open} onOpenChange={(v) => !v && handleClose()}>
      <DialogContent className="max-w-lg">
        <DialogHeader>
          <DialogTitle>{isEditing ? 'Edit Resource' : 'Add Resource'}</DialogTitle>
          <DialogDescription>
            {isEditing ? 'Update the learning resource details.' : 'Add a new learning resource for students.'}
          </DialogDescription>
        </DialogHeader>

        <form onSubmit={handleSubmit(onSubmit)} className="space-y-4 mt-2">
          <div className="grid grid-cols-2 gap-4">
            <FormField label="Topic" htmlFor="res-topic" error={errors.topicId?.message} required>
              <Select
                id="res-topic"
                options={topicOptions}
                value={watch('topicId')}
                onChange={(v) => { setValue('topicId', v, { shouldDirty: true }); setValue('subtopicId', '') }}
                placeholder="Select topic"
                error={!!errors.topicId}
              />
            </FormField>
            <FormField label="Subtopic" htmlFor="res-subtopic">
              <Select
                id="res-subtopic"
                options={subtopicOptions}
                value={watch('subtopicId') ?? ''}
                onChange={(v) => setValue('subtopicId', v, { shouldDirty: true })}
                placeholder="None"
                disabled={!selectedTopicId}
              />
            </FormField>
          </div>

          <FormField label="Title" htmlFor="res-title" error={errors.title?.message} required>
            <Input id="res-title" placeholder="e.g. Binary Trees Explained" error={!!errors.title} {...register('title')} />
          </FormField>

          <FormField label="URL" htmlFor="res-url" error={errors.url?.message} required>
            <Input id="res-url" type="url" placeholder="https://..." error={!!errors.url} {...register('url')} />
          </FormField>

          <FormField label="Type" htmlFor="res-type" error={errors.resourceType?.message} required>
            <Select
              id="res-type"
              options={RESOURCE_TYPE_OPTIONS}
              value={watch('resourceType')}
              onChange={(v) => setValue('resourceType', v as ResourceType, { shouldDirty: true })}
              error={!!errors.resourceType}
            />
          </FormField>

          <FormField label="Description" htmlFor="res-desc" error={errors.description?.message}>
            <Textarea id="res-desc" placeholder="Brief description (optional)" rows={2} {...register('description')} />
          </FormField>

          <DialogFooter>
            <Button type="button" variant="outline" onClick={handleClose}>Cancel</Button>
            <Button type="submit" isLoading={isSubmitting} disabled={!isDirty && isEditing}>
              {isEditing ? 'Save changes' : 'Add resource'}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  )
}

function AdminResourcesPage() {
  const { profile } = useAuth()
  const toast = useToast()
  const queryClient = useQueryClient()

  const [search, setSearch] = useState('')
  const [filterTopicId, setFilterTopicId] = useState('')
  const [filterType, setFilterType] = useState('')
  const [dialogOpen, setDialogOpen] = useState(false)
  const [editingResource, setEditingResource] = useState<LearningResource | null>(null)
  const [deletingResource, setDeletingResource] = useState<LearningResource | null>(null)

  const debouncedSearch = useDebounce(search, 250)

  const { data: topics = [] } = useQuery({ queryKey: ['topics'], queryFn: () => topicService.getAll() })

  const { data: resources = [], isLoading } = useQuery({
    queryKey: ['resources'],
    queryFn: () => resourceService.getAll(),
  })

  const topicMap = Object.fromEntries(topics.map((t) => [t.id, t.name]))
  const topicFilterOptions = [{ value: '', label: 'All topics' }, ...topics.map((t) => ({ value: t.id, label: t.name }))]
  const typeFilterOptions = [{ value: '', label: 'All types' }, ...RESOURCE_TYPE_OPTIONS]

  const toggleMutation = useMutation({
    mutationFn: ({ id, isActive }: { id: string; isActive: boolean }) => resourceService.toggleActive(id, isActive),
    onSuccess: () => { void queryClient.invalidateQueries({ queryKey: ['resources'] }) },
    onError: (err) => { toast.error('Failed to update resource', formatError(err)) },
  })

  const deleteMutation = useMutation({
    mutationFn: (id: string) => resourceService.delete(id),
    onSuccess: () => {
      toast.success('Resource deleted')
      void queryClient.invalidateQueries({ queryKey: ['resources'] })
      setDeletingResource(null)
    },
    onError: (err) => { toast.error('Failed to delete resource', formatError(err)); setDeletingResource(null) },
  })

  const filtered = resources.filter((r) => {
    const matchSearch =
      r.title.toLowerCase().includes(debouncedSearch.toLowerCase()) ||
      (r.description ?? '').toLowerCase().includes(debouncedSearch.toLowerCase())
    const matchTopic = !filterTopicId || r.topicId === filterTopicId
    const matchType = !filterType || r.resourceType === filterType
    return matchSearch && matchTopic && matchType
  })

  const openCreate = () => { setEditingResource(null); setDialogOpen(true) }
  const openEdit = (r: LearningResource) => { setEditingResource(r); setDialogOpen(true) }

  return (
    <motion.div
      initial={{ opacity: 0, y: 12 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.3 }}
      className="space-y-6"
    >
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold text-(--color-foreground)">Learning Resources</h1>
          <p className="mt-1 text-sm text-muted-foreground">
            Manage links to videos, articles, and practice materials for each topic.
          </p>
        </div>
        <Button onClick={openCreate} className="shrink-0">
          <Plus className="h-4 w-4" />
          Add resource
        </Button>
      </div>

      <div className="flex flex-col sm:flex-row gap-3">
        <div className="relative flex-1">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" aria-hidden="true" />
          <Input
            placeholder="Search resources..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className="pl-9"
          />
        </div>
        <div className="w-full sm:w-44">
          <Select options={topicFilterOptions} value={filterTopicId} onChange={setFilterTopicId} aria-label="Filter by topic" />
        </div>
        <div className="w-full sm:w-36">
          <Select options={typeFilterOptions} value={filterType} onChange={setFilterType} aria-label="Filter by type" />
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
          icon={<Link2 className="h-7 w-7" />}
          title={search || filterTopicId || filterType ? 'No resources found' : 'No resources yet'}
          description={
            search || filterTopicId || filterType
              ? 'Try adjusting your search or filters.'
              : 'Add learning resources to help students prepare.'
          }
          action={!search && !filterTopicId && !filterType ? { label: 'Add resource', onClick: openCreate } : undefined}
        />
      ) : (
        <div className="space-y-2">
          {filtered.map((res) => (
            <motion.div
              key={res.id}
              layout
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              className="flex items-start gap-4 rounded-xl border border-(--color-border) bg-(--color-card) p-4 transition-shadow hover:shadow-md"
            >
              <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg bg-primary-50">
                <Link2 className="h-5 w-5 text-(--color-primary)" aria-hidden="true" />
              </div>

              <div className="flex-1 min-w-0">
                <div className="flex flex-wrap items-center gap-2">
                  <span className="font-semibold text-(--color-foreground) truncate">{res.title}</span>
                  <Badge variant={RESOURCE_TYPE_BADGE[res.resourceType]}>
                    {RESOURCE_TYPE_LABELS[res.resourceType]}
                  </Badge>
                  {!res.isActive && <Badge variant="secondary">Inactive</Badge>}
                </div>
                <div className="mt-0.5 flex items-center gap-1.5 text-xs text-muted-foreground">
                  <span>{topicMap[res.topicId] ?? 'Unknown topic'}</span>
                  <span aria-hidden="true">·</span>
                  <a
                    href={res.url}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="flex items-center gap-1 hover:text-(--color-primary) transition-colors truncate max-w-xs"
                  >
                    {res.url}
                    <ExternalLink className="h-3 w-3 shrink-0" aria-hidden="true" />
                  </a>
                </div>
                {res.description && (
                  <p className="mt-0.5 text-sm text-muted-foreground line-clamp-1">{res.description}</p>
                )}
              </div>

              <div className="flex items-center gap-1 shrink-0">
                <Button
                  variant="ghost"
                  size="icon"
                  onClick={() => toggleMutation.mutate({ id: res.id, isActive: !res.isActive })}
                  aria-label={res.isActive ? 'Deactivate resource' : 'Activate resource'}
                >
                  {res.isActive
                    ? <ToggleRight className="h-4 w-4 text-success" />
                    : <ToggleLeft className="h-4 w-4 text-muted-foreground" />}
                </Button>
                <Button variant="ghost" size="icon" onClick={() => openEdit(res)} aria-label={`Edit ${res.title}`}>
                  <Pencil className="h-4 w-4" />
                </Button>
                <Button
                  variant="ghost"
                  size="icon"
                  onClick={() => setDeletingResource(res)}
                  aria-label={`Delete ${res.title}`}
                  className="text-muted-foreground hover:text-destructive"
                >
                  <Trash2 className="h-4 w-4" />
                </Button>
              </div>
            </motion.div>
          ))}
        </div>
      )}

      <ResourceDialog
        open={dialogOpen}
        onClose={() => setDialogOpen(false)}
        resource={editingResource}
        onSaved={() => setDialogOpen(false)}
        userId={profile?.userId ?? ''}
      />

      <ConfirmationDialog
        open={!!deletingResource}
        onClose={() => setDeletingResource(null)}
        onConfirm={() => deletingResource && deleteMutation.mutate(deletingResource.id)}
        title="Delete resource"
        description={`Are you sure you want to delete "${deletingResource?.title}"?`}
        confirmLabel="Delete resource"
        isLoading={deleteMutation.isPending}
      />
    </motion.div>
  )
}

export { AdminResourcesPage }
