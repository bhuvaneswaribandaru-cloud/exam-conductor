import { supabase } from '@/supabase/client'
import { logError } from '@/utils/errorFormatter'
import type { Database } from '@/supabase/database.types'
import type { Question, Topic, Subtopic, QuestionType } from '@/types'

type QuestionUpdate = Database['public']['Tables']['questions']['Update']
type DifficultyLevel = 'easy' | 'medium' | 'hard'

function mapQuestion(row: {
  id: string; topic_id: string; subtopic_id: string | null; question_text: string
  question_type: string; correct_answer: string; explanation: string | null
  difficulty: string | null; display_order: number; is_active: boolean
  created_at: string; updated_at: string; created_by: string | null
  question_options?: Array<{
    id: string; question_id: string; option_key: string; option_text: string
    display_order: number; created_at: string
  }>
}): Question {
  return {
    id: row.id,
    topicId: row.topic_id,
    subtopicId: row.subtopic_id,
    questionText: row.question_text,
    questionType: row.question_type as QuestionType,
    correctAnswer: row.correct_answer,
    explanation: row.explanation,
    difficulty: row.difficulty ?? 'medium',
    displayOrder: row.display_order,
    isActive: row.is_active,
    createdAt: row.created_at,
    updatedAt: row.updated_at,
    createdBy: row.created_by,
    options: (row.question_options ?? [])
      .sort((a, b) => a.display_order - b.display_order)
      .map((o) => ({
        id: o.id,
        questionId: o.question_id,
        optionKey: o.option_key,
        optionText: o.option_text,
        displayOrder: o.display_order,
        createdAt: o.created_at,
      })),
  }
}

export interface QuestionOptionInput {
  optionKey: string
  optionText: string
}

export interface CreateQuestionInput {
  topicId: string
  subtopicId?: string | null
  questionText: string
  questionType: QuestionType
  correctAnswer: string
  explanation?: string | null
  difficulty: DifficultyLevel
  options?: QuestionOptionInput[]
  displayOrder?: number
}

export interface UpdateQuestionInput {
  topicId?: string
  subtopicId?: string | null
  questionText?: string
  questionType?: QuestionType
  correctAnswer?: string
  explanation?: string | null
  difficulty?: DifficultyLevel
  displayOrder?: number
  isActive?: boolean
  options?: QuestionOptionInput[]
}

export interface QuestionFilters {
  topicId?: string
  subtopicId?: string
  difficulty?: DifficultyLevel
  questionType?: QuestionType
  isActive?: boolean
  search?: string
}

export interface PaginatedQuestions {
  questions: Question[]
  total: number
}

export const questionService = {
  // ── Legacy helpers used by exam engine ───────────────────────────────────

  async getActiveTopics(): Promise<Topic[]> {
    const { data, error } = await supabase
      .from('topics')
      .select('*')
      .eq('is_active', true)
      .order('display_order', { ascending: true })

    if (error) { logError('questionService.getActiveTopics', error); return [] }

    return (data ?? []).map((row) => ({
      id: row.id,
      name: row.name,
      description: row.description,
      displayOrder: row.display_order,
      isActive: row.is_active,
      questionsPerAttempt: row.questions_per_attempt,
      createdAt: row.created_at,
      updatedAt: row.updated_at,
      createdBy: row.created_by,
    }))
  },

  async getSubtopicsByTopic(topicId: string): Promise<Subtopic[]> {
    const { data, error } = await supabase
      .from('subtopics')
      .select('*')
      .eq('topic_id', topicId)
      .eq('is_active', true)
      .order('display_order', { ascending: true })

    if (error) { logError('questionService.getSubtopicsByTopic', error); return [] }

    return (data ?? []).map((row) => ({
      id: row.id,
      topicId: row.topic_id,
      name: row.name,
      description: row.description,
      displayOrder: row.display_order,
      isActive: row.is_active,
      createdAt: row.created_at,
      updatedAt: row.updated_at,
      createdBy: row.created_by,
    }))
  },

  async getQuestionsByTopic(topicId: string): Promise<Question[]> {
    const { data, error } = await supabase
      .from('questions')
      .select('*, question_options(*)')
      .eq('topic_id', topicId)
      .eq('is_active', true)
      .order('display_order', { ascending: true })

    if (error) { logError('questionService.getQuestionsByTopic', error); return [] }
    return (data ?? []).map(mapQuestion)
  },

  // ── Full CRUD ──────────────────────────────────────────────────────────────

  async list(filters: QuestionFilters, page = 1, pageSize = 20): Promise<PaginatedQuestions> {
    let query = supabase
      .from('questions')
      .select('*, question_options(*)', { count: 'exact' })

    if (filters.topicId) query = query.eq('topic_id', filters.topicId)
    if (filters.subtopicId) query = query.eq('subtopic_id', filters.subtopicId)
    if (filters.difficulty) query = query.eq('difficulty', filters.difficulty)
    if (filters.questionType) query = query.eq('question_type', filters.questionType)
    if (filters.isActive !== undefined) query = query.eq('is_active', filters.isActive)
    if (filters.search) query = query.ilike('question_text', `%${filters.search}%`)

    const from = (page - 1) * pageSize
    query = query.order('created_at', { ascending: false }).range(from, from + pageSize - 1)

    const { data, error, count } = await query

    if (error) {
      logError('questionService.list', error)
      return { questions: [], total: 0 }
    }

    return {
      questions: (data ?? []).map(mapQuestion),
      total: count ?? 0,
    }
  },

  async getById(id: string): Promise<Question | null> {
    const { data, error } = await supabase
      .from('questions')
      .select('*, question_options(*)')
      .eq('id', id)
      .single()

    if (error) { logError('questionService.getById', error); return null }
    return data ? mapQuestion(data) : null
  },

  async create(input: CreateQuestionInput, createdBy: string): Promise<Question> {
    const { count } = await supabase
      .from('questions')
      .select('*', { count: 'exact', head: true })
      .eq('topic_id', input.topicId)

    const { data: question, error: qErr } = await supabase
      .from('questions')
      .insert({
        topic_id: input.topicId,
        subtopic_id: input.subtopicId ?? null,
        question_text: input.questionText.trim(),
        question_type: input.questionType,
        correct_answer: input.correctAnswer.trim(),
        explanation: input.explanation?.trim() ?? null,
        difficulty: input.difficulty,
        display_order: input.displayOrder ?? (count ?? 0) + 1,
        is_active: true,
        created_by: createdBy,
      })
      .select()
      .single()

    if (qErr) {
      logError('questionService.create', qErr)
      throw new Error('Failed to create question. Please try again.')
    }

    if (input.options && input.options.length > 0) {
      const optionRows = input.options.map((o, idx) => ({
        question_id: question.id,
        option_key: o.optionKey,
        option_text: o.optionText.trim(),
        display_order: idx + 1,
      }))
      const { error: oErr } = await supabase.from('question_options').insert(optionRows)
      if (oErr) logError('questionService.create options', oErr)
    }

    const created = await questionService.getById(question.id)
    if (!created) throw new Error('Question created but could not be retrieved.')
    return created
  },

  async update(id: string, input: UpdateQuestionInput): Promise<Question> {
    const payload: QuestionUpdate = { updated_at: new Date().toISOString() }
    if (input.topicId !== undefined) payload.topic_id = input.topicId
    if (input.subtopicId !== undefined) payload.subtopic_id = input.subtopicId
    if (input.questionText !== undefined) payload.question_text = input.questionText.trim()
    if (input.questionType !== undefined) payload.question_type = input.questionType
    if (input.correctAnswer !== undefined) payload.correct_answer = input.correctAnswer.trim()
    if (input.explanation !== undefined) payload.explanation = input.explanation?.trim() ?? null
    if (input.difficulty !== undefined) payload.difficulty = input.difficulty
    if (input.displayOrder !== undefined) payload.display_order = input.displayOrder
    if (input.isActive !== undefined) payload.is_active = input.isActive

    const { error: qErr } = await supabase.from('questions').update(payload).eq('id', id)

    if (qErr) {
      logError('questionService.update', qErr)
      throw new Error('Failed to update question. Please try again.')
    }

    if (input.options !== undefined) {
      await supabase.from('question_options').delete().eq('question_id', id)

      if (input.options.length > 0) {
        const optionRows = input.options.map((o, idx) => ({
          question_id: id,
          option_key: o.optionKey,
          option_text: o.optionText.trim(),
          display_order: idx + 1,
        }))
        await supabase.from('question_options').insert(optionRows)
      }
    }

    const updated = await questionService.getById(id)
    if (!updated) throw new Error('Question updated but could not be retrieved.')
    return updated
  },

  async toggleActive(id: string, isActive: boolean): Promise<void> {
    const { error } = await supabase
      .from('questions')
      .update({ is_active: isActive, updated_at: new Date().toISOString() })
      .eq('id', id)

    if (error) {
      logError('questionService.toggleActive', error)
      throw new Error('Failed to update question status.')
    }
  },

  async delete(id: string): Promise<void> {
    await supabase.from('question_options').delete().eq('question_id', id)
    const { error } = await supabase.from('questions').delete().eq('id', id)

    if (error) {
      logError('questionService.delete', error)
      throw new Error('Failed to delete question. Please try again.')
    }
  },

  async bulkInsert(questions: CreateQuestionInput[], createdBy: string): Promise<{ created: number; errors: string[] }> {
    let created = 0
    const errors: string[] = []

    for (const q of questions) {
      try {
        await questionService.create(q, createdBy)
        created++
      } catch (err) {
        errors.push(err instanceof Error ? err.message : 'Unknown error')
      }
    }

    return { created, errors }
  },

  async getCountByTopic(): Promise<Record<string, number>> {
    const { data, error } = await supabase
      .from('questions')
      .select('topic_id')
      .eq('is_active', true)

    if (error) { logError('questionService.getCountByTopic', error); return {} }

    const counts: Record<string, number> = {}
    for (const row of data ?? []) {
      counts[row.topic_id] = (counts[row.topic_id] ?? 0) + 1
    }
    return counts
  },
}
