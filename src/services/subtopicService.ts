import { supabase } from '@/supabase/client'
import { logError } from '@/utils/errorFormatter'
import type { Database } from '@/supabase/database.types'
import type { Subtopic } from '@/types'

type SubtopicRow = Database['public']['Tables']['subtopics']['Row']
type SubtopicUpdate = Database['public']['Tables']['subtopics']['Update']

function mapSubtopic(row: SubtopicRow): Subtopic {
  return {
    id: row.id,
    topicId: row.topic_id,
    name: row.name,
    description: row.description,
    displayOrder: row.display_order,
    isActive: row.is_active,
    createdAt: row.created_at,
    updatedAt: row.updated_at,
    createdBy: row.created_by,
  }
}

export interface CreateSubtopicInput {
  topicId: string
  name: string
  description?: string | null
  displayOrder?: number
}

export interface UpdateSubtopicInput {
  name?: string
  description?: string | null
  displayOrder?: number
  isActive?: boolean
  topicId?: string
}

export const subtopicService = {
  async getAll(): Promise<Subtopic[]> {
    const { data, error } = await supabase
      .from('subtopics')
      .select('*')
      .order('display_order', { ascending: true })
      .order('name', { ascending: true })

    if (error) { logError('subtopicService.getAll', error); return [] }
    return (data ?? []).map(mapSubtopic)
  },

  async getByTopic(topicId: string): Promise<Subtopic[]> {
    const { data, error } = await supabase
      .from('subtopics')
      .select('*')
      .eq('topic_id', topicId)
      .order('display_order', { ascending: true })

    if (error) { logError('subtopicService.getByTopic', error); return [] }
    return (data ?? []).map(mapSubtopic)
  },

  async getActive(topicId?: string): Promise<Subtopic[]> {
    let query = supabase.from('subtopics').select('*').eq('is_active', true)
    if (topicId) query = query.eq('topic_id', topicId)
    const { data, error } = await query.order('display_order', { ascending: true })

    if (error) { logError('subtopicService.getActive', error); return [] }
    return (data ?? []).map(mapSubtopic)
  },

  async create(input: CreateSubtopicInput, createdBy: string): Promise<Subtopic> {
    const { count } = await supabase
      .from('subtopics')
      .select('*', { count: 'exact', head: true })
      .eq('topic_id', input.topicId)

    const { data, error } = await supabase
      .from('subtopics')
      .insert({
        topic_id: input.topicId,
        name: input.name.trim(),
        description: input.description?.trim() ?? null,
        display_order: input.displayOrder ?? (count ?? 0) + 1,
        is_active: true,
        created_by: createdBy,
      })
      .select()
      .single()

    if (error) {
      if (error.code === '23505') throw new Error(`A subtopic named "${input.name}" already exists in this topic.`)
      logError('subtopicService.create', error)
      throw new Error('Failed to create subtopic. Please try again.')
    }

    return mapSubtopic(data)
  },

  async update(id: string, input: UpdateSubtopicInput): Promise<Subtopic> {
    const payload: SubtopicUpdate = { updated_at: new Date().toISOString() }
    if (input.name !== undefined) payload.name = input.name.trim()
    if (input.description !== undefined) payload.description = input.description?.trim() ?? null
    if (input.displayOrder !== undefined) payload.display_order = input.displayOrder
    if (input.isActive !== undefined) payload.is_active = input.isActive
    if (input.topicId !== undefined) payload.topic_id = input.topicId

    const { data, error } = await supabase
      .from('subtopics')
      .update(payload)
      .eq('id', id)
      .select()
      .single()

    if (error) {
      if (error.code === '23505') throw new Error('A subtopic with this name already exists in this topic.')
      logError('subtopicService.update', error)
      throw new Error('Failed to update subtopic. Please try again.')
    }

    return mapSubtopic(data)
  },

  async toggleActive(id: string, isActive: boolean): Promise<void> {
    const { error } = await supabase
      .from('subtopics')
      .update({ is_active: isActive, updated_at: new Date().toISOString() })
      .eq('id', id)

    if (error) {
      logError('subtopicService.toggleActive', error)
      throw new Error('Failed to update subtopic status.')
    }
  },

  async delete(id: string): Promise<void> {
    const { error } = await supabase.from('subtopics').delete().eq('id', id)

    if (error) {
      logError('subtopicService.delete', error)
      throw new Error('Failed to delete subtopic. Please try again.')
    }
  },
}
