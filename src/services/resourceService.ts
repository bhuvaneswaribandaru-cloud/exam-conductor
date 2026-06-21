import { supabase } from '@/supabase/client'
import { logError } from '@/utils/errorFormatter'
import type { Database } from '@/supabase/database.types'
import type { LearningResource, ResourceType } from '@/types'

type ResourceRow = Database['public']['Tables']['learning_resources']['Row']
type ResourceUpdate = Database['public']['Tables']['learning_resources']['Update']

function mapResource(row: ResourceRow): LearningResource {
  return {
    id: row.id,
    topicId: row.topic_id,
    subtopicId: row.subtopic_id,
    title: row.title,
    url: row.url,
    resourceType: row.resource_type as ResourceType,
    description: row.description,
    isActive: row.is_active,
    createdAt: row.created_at,
    updatedAt: row.updated_at,
    createdBy: row.created_by,
  }
}

export interface CreateResourceInput {
  topicId: string
  subtopicId?: string | null
  title: string
  url: string
  resourceType: ResourceType
  description?: string | null
}

export interface UpdateResourceInput {
  topicId?: string
  subtopicId?: string | null
  title?: string
  url?: string
  resourceType?: ResourceType
  description?: string | null
  isActive?: boolean
}

export const RESOURCE_TYPE_LABELS: Record<ResourceType, string> = {
  video: 'Video',
  article: 'Article',
  document: 'Document',
  practice: 'Practice',
}

export const resourceService = {
  async getAll(): Promise<LearningResource[]> {
    const { data, error } = await supabase
      .from('learning_resources')
      .select('*')
      .order('created_at', { ascending: false })

    if (error) { logError('resourceService.getAll', error); return [] }
    return (data ?? []).map(mapResource)
  },

  async getByTopic(topicId: string): Promise<LearningResource[]> {
    const { data, error } = await supabase
      .from('learning_resources')
      .select('*')
      .eq('topic_id', topicId)
      .eq('is_active', true)
      .order('created_at', { ascending: false })

    if (error) { logError('resourceService.getByTopic', error); return [] }
    return (data ?? []).map(mapResource)
  },

  async create(input: CreateResourceInput, createdBy: string): Promise<LearningResource> {
    const { data, error } = await supabase
      .from('learning_resources')
      .insert({
        topic_id: input.topicId,
        subtopic_id: input.subtopicId ?? null,
        title: input.title.trim(),
        url: input.url.trim(),
        resource_type: input.resourceType,
        description: input.description?.trim() ?? null,
        is_active: true,
        created_by: createdBy,
      })
      .select()
      .single()

    if (error) {
      logError('resourceService.create', error)
      throw new Error('Failed to create resource. Please try again.')
    }

    return mapResource(data)
  },

  async update(id: string, input: UpdateResourceInput): Promise<LearningResource> {
    const payload: ResourceUpdate = { updated_at: new Date().toISOString() }
    if (input.topicId !== undefined) payload.topic_id = input.topicId
    if (input.subtopicId !== undefined) payload.subtopic_id = input.subtopicId
    if (input.title !== undefined) payload.title = input.title.trim()
    if (input.url !== undefined) payload.url = input.url.trim()
    if (input.resourceType !== undefined) payload.resource_type = input.resourceType
    if (input.description !== undefined) payload.description = input.description?.trim() ?? null
    if (input.isActive !== undefined) payload.is_active = input.isActive

    const { data, error } = await supabase
      .from('learning_resources')
      .update(payload)
      .eq('id', id)
      .select()
      .single()

    if (error) {
      logError('resourceService.update', error)
      throw new Error('Failed to update resource. Please try again.')
    }

    return mapResource(data)
  },

  async toggleActive(id: string, isActive: boolean): Promise<void> {
    const { error } = await supabase
      .from('learning_resources')
      .update({ is_active: isActive, updated_at: new Date().toISOString() })
      .eq('id', id)

    if (error) {
      logError('resourceService.toggleActive', error)
      throw new Error('Failed to update resource status.')
    }
  },

  async delete(id: string): Promise<void> {
    const { error } = await supabase.from('learning_resources').delete().eq('id', id)

    if (error) {
      logError('resourceService.delete', error)
      throw new Error('Failed to delete resource. Please try again.')
    }
  },
}
