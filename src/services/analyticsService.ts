import { supabase } from '@/supabase/client'
import { logError } from '@/utils/errorFormatter'

export interface TopicAnalytics {
  topicId: string
  topicName: string
  totalAttempts: number
  averageScore: number
  averageTimeSecs: number
}

export interface UserProgress {
  userId: string
  totalAttempts: number
  averageScore: number
  topicsAttempted: number
  lastAttemptAt: string | null
}

export interface DashboardStats {
  totalQuestions: number
  activeTopics: number
  totalUsers: number
  totalAttempts: number
  averageScore: number
}

export interface RecentAttempt {
  id: string
  userId: string
  userName: string
  topicName: string
  scorePercentage: number | null
  startedAt: string
  status: string
}

export interface UserRow {
  id: string
  userId: string
  name: string
  email: string
  role: string
  totalAttempts: number
  averageScore: number
  lastAttemptAt: string | null
}

export const analyticsService = {
  async getDashboardStats(): Promise<DashboardStats> {
    const [questionsRes, topicsRes, usersRes, attemptsRes] = await Promise.all([
      supabase.from('questions').select('*', { count: 'exact', head: true }).eq('is_active', true),
      supabase.from('topics').select('*', { count: 'exact', head: true }).eq('is_active', true),
      supabase.from('profiles').select('*', { count: 'exact', head: true }).eq('role', 'user'),
      supabase.from('exam_attempts').select('score_percentage').eq('status', 'completed'),
    ])

    const scores = (attemptsRes.data ?? []).map((r) => r.score_percentage ?? 0)
    const avgScore = scores.length > 0 ? scores.reduce((a, b) => a + b, 0) / scores.length : 0

    return {
      totalQuestions: questionsRes.count ?? 0,
      activeTopics: topicsRes.count ?? 0,
      totalUsers: usersRes.count ?? 0,
      totalAttempts: scores.length,
      averageScore: Math.round(avgScore * 10) / 10,
    }
  },

  async getRecentAttempts(limit = 10): Promise<RecentAttempt[]> {
    const { data, error } = await supabase
      .from('exam_attempts')
      .select('id, user_id, topic_id, score_percentage, started_at, status, profiles(name), topics(name)')
      .order('started_at', { ascending: false })
      .limit(limit)

    if (error) { logError('analyticsService.getRecentAttempts', error); return [] }

    type NameRow = { name?: string } | null
    return (data ?? []).map((row) => {
      const profile = (Array.isArray(row.profiles) ? row.profiles[0] : row.profiles) as NameRow
      const topic = (Array.isArray(row.topics) ? row.topics[0] : row.topics) as NameRow
      return {
        id: row.id,
        userId: row.user_id,
        userName: profile?.name ?? 'Unknown',
        topicName: topic?.name ?? 'Unknown',
        scorePercentage: row.score_percentage,
        startedAt: row.started_at,
        status: row.status,
      }
    })
  },

  async getTopicAnalytics(): Promise<TopicAnalytics[]> {
    const { data, error } = await supabase
      .from('exam_attempts')
      .select('topic_id, topics(name), score_percentage, time_taken_seconds')
      .eq('status', 'completed')

    if (error) { logError('analyticsService.getTopicAnalytics', error); return [] }

    const grouped = new Map<string, { name: string; scores: number[]; times: number[] }>()

    for (const row of data ?? []) {
      if (!row.topic_id) continue
      const topic = (Array.isArray(row.topics) ? row.topics[0] : row.topics) as { name?: string } | null
      const topicName = topic?.name ?? 'Unknown'

      if (!grouped.has(row.topic_id)) {
        grouped.set(row.topic_id, { name: topicName, scores: [], times: [] })
      }
      const entry = grouped.get(row.topic_id)!
      if (row.score_percentage !== null) entry.scores.push(row.score_percentage)
      if (row.time_taken_seconds !== null) entry.times.push(row.time_taken_seconds)
    }

    return Array.from(grouped.entries()).map(([topicId, { name, scores, times }]) => ({
      topicId,
      topicName: name,
      totalAttempts: scores.length,
      averageScore: scores.length > 0 ? scores.reduce((a, b) => a + b, 0) / scores.length : 0,
      averageTimeSecs: times.length > 0 ? times.reduce((a, b) => a + b, 0) / times.length : 0,
    }))
  },

  async getUserProgress(userId: string): Promise<UserProgress | null> {
    const { data, error } = await supabase
      .from('exam_attempts')
      .select('topic_id, score_percentage, created_at')
      .eq('user_id', userId)
      .eq('status', 'completed')
      .order('created_at', { ascending: false })

    if (error) { logError('analyticsService.getUserProgress', error); return null }

    if (!data?.length) {
      return { userId, totalAttempts: 0, averageScore: 0, topicsAttempted: 0, lastAttemptAt: null }
    }

    const scores = data.map((r) => r.score_percentage ?? 0)
    const uniqueTopics = new Set(data.map((r) => r.topic_id)).size

    return {
      userId,
      totalAttempts: data.length,
      averageScore: scores.reduce((a, b) => a + b, 0) / scores.length,
      topicsAttempted: uniqueTopics,
      lastAttemptAt: data[0]?.created_at ?? null,
    }
  },

  async getAllUsers(): Promise<UserRow[]> {
    const { data: profiles, error } = await supabase
      .from('profiles')
      .select('id, user_id, name, email, role')
      .order('name', { ascending: true })

    if (error) { logError('analyticsService.getAllUsers', error); return [] }

    const { data: attempts } = await supabase
      .from('exam_attempts')
      .select('user_id, score_percentage, started_at')
      .eq('status', 'completed')
      .order('started_at', { ascending: false })

    const attemptsByUser = new Map<string, { scores: number[]; lastAt: string | null }>()
    for (const a of attempts ?? []) {
      if (!attemptsByUser.has(a.user_id)) {
        attemptsByUser.set(a.user_id, { scores: [], lastAt: null })
      }
      const entry = attemptsByUser.get(a.user_id)!
      if (a.score_percentage !== null) entry.scores.push(a.score_percentage)
      if (!entry.lastAt) entry.lastAt = a.started_at
    }

    return (profiles ?? []).map((p) => {
      const ua = attemptsByUser.get(p.user_id) ?? { scores: [], lastAt: null }
      const avg = ua.scores.length > 0 ? ua.scores.reduce((a, b) => a + b, 0) / ua.scores.length : 0
      return {
        id: p.id,
        userId: p.user_id,
        name: p.name,
        email: p.email,
        role: p.role,
        totalAttempts: ua.scores.length,
        averageScore: Math.round(avg * 10) / 10,
        lastAttemptAt: ua.lastAt,
      }
    })
  },
}
