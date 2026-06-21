import { supabase } from '@/supabase/client'
import { logError } from '@/utils/errorFormatter'
import type { Database } from '@/supabase/database.types'
import type { Topic } from '@/types'

type TopicRow = Database['public']['Tables']['topics']['Row']
type TopicUpdate = Database['public']['Tables']['topics']['Update']

function mapTopic(row: TopicRow): Topic {
  return {
    id: row.id,
    name: row.name,
    description: row.description,
    displayOrder: row.display_order,
    isActive: row.is_active,
    questionsPerAttempt: row.questions_per_attempt,
    createdAt: row.created_at,
    updatedAt: row.updated_at,
    createdBy: row.created_by,
  }
}

export interface CreateTopicInput {
  name: string
  description?: string | null
  questionsPerAttempt?: number
  displayOrder?: number
}

export interface UpdateTopicInput {
  name?: string
  description?: string | null
  questionsPerAttempt?: number
  displayOrder?: number
  isActive?: boolean
}

export const topicService = {
  async getAll(): Promise<Topic[]> {
    const { data, error } = await supabase
      .from('topics')
      .select('*')
      .order('display_order', { ascending: true })
      .order('name', { ascending: true })

    if (error) { logError('topicService.getAll', error); return [] }
    return (data ?? []).map(mapTopic)
  },

  async getActive(): Promise<Topic[]> {
    const { data, error } = await supabase
      .from('topics')
      .select('*')
      .eq('is_active', true)
      .order('display_order', { ascending: true })

    if (error) { logError('topicService.getActive', error); return [] }
    return (data ?? []).map(mapTopic)
  },

  async getById(id: string): Promise<Topic | null> {
    const { data, error } = await supabase
      .from('topics')
      .select('*')
      .eq('id', id)
      .single()

    if (error) { logError('topicService.getById', error); return null }
    return data ? mapTopic(data) : null
  },

  async create(input: CreateTopicInput, createdBy: string): Promise<Topic> {
    const { count } = await supabase
      .from('topics')
      .select('*', { count: 'exact', head: true })

    const { data, error } = await supabase
      .from('topics')
      .insert({
        name: input.name.trim(),
        description: input.description?.trim() ?? null,
        questions_per_attempt: input.questionsPerAttempt ?? 10,
        display_order: input.displayOrder ?? (count ?? 0) + 1,
        is_active: true,
        created_by: createdBy,
      })
      .select()
      .single()

    if (error) {
      if (error.code === '23505') throw new Error(`A topic named "${input.name}" already exists.`)
      logError('topicService.create', error)
      throw new Error('Failed to create topic. Please try again.')
    }

    return mapTopic(data)
  },

  async update(id: string, input: UpdateTopicInput): Promise<Topic> {
    const payload: TopicUpdate = { updated_at: new Date().toISOString() }
    if (input.name !== undefined) payload.name = input.name.trim()
    if (input.description !== undefined) payload.description = input.description?.trim() ?? null
    if (input.questionsPerAttempt !== undefined) payload.questions_per_attempt = input.questionsPerAttempt
    if (input.displayOrder !== undefined) payload.display_order = input.displayOrder
    if (input.isActive !== undefined) payload.is_active = input.isActive

    const { data, error } = await supabase
      .from('topics')
      .update(payload)
      .eq('id', id)
      .select()
      .single()

    if (error) {
      if (error.code === '23505') throw new Error('A topic with this name already exists.')
      logError('topicService.update', error)
      throw new Error('Failed to update topic. Please try again.')
    }

    return mapTopic(data)
  },

  async toggleActive(id: string, isActive: boolean): Promise<void> {
    const { error } = await supabase
      .from('topics')
      .update({ is_active: isActive, updated_at: new Date().toISOString() })
      .eq('id', id)

    if (error) {
      logError('topicService.toggleActive', error)
      throw new Error('Failed to update topic status.')
    }
  },

  async delete(id: string): Promise<void> {
    const { error } = await supabase.from('topics').delete().eq('id', id)

    if (error) {
      if (error.code === '23503') {
        throw new Error('This topic has associated questions. Delete or reassign them first.')
      }
      logError('topicService.delete', error)
      throw new Error('Failed to delete topic. Please try again.')
    }
  },

  async getQuestionCount(topicId: string): Promise<number> {
    const { count, error } = await supabase
      .from('questions')
      .select('*', { count: 'exact', head: true })
      .eq('topic_id', topicId)

    if (error) return 0
    return count ?? 0
  },
}
