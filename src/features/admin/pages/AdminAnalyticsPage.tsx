import { useQuery } from '@tanstack/react-query'
import { motion } from 'framer-motion'
import type { BarChart3 } from 'lucide-react'
import { TrendingUp, Users, Target, Clock } from 'lucide-react'
import { analyticsService } from '@/services/analyticsService'
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/Card'
import { Badge } from '@/components/ui/Badge'
import { Skeleton } from '@/components/ui/Skeleton'

// ─── Summary stat card ────────────────────────────────────────────────────────

function SummaryCard({
  icon: Icon,
  label,
  value,
  sub,
  isLoading,
}: {
  icon: typeof BarChart3
  label: string
  value: string | number
  sub?: string
  isLoading?: boolean
}) {
  return (
    <Card>
      <CardContent className="pt-5">
        <div className="flex items-center justify-between">
          <div className="flex-1">
            <p className="text-sm text-muted-foreground">{label}</p>
            {isLoading ? <Skeleton className="mt-1 h-7 w-16" /> : (
              <p className="mt-1 text-2xl font-bold text-(--color-foreground)">{value}</p>
            )}
            {sub && <p className="mt-0.5 text-xs text-muted-foreground">{sub}</p>}
          </div>
          <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-primary-50">
            <Icon className="h-5 w-5 text-(--color-primary)" />
          </div>
        </div>
      </CardContent>
    </Card>
  )
}

// ─── Topic performance table ──────────────────────────────────────────────────

function TopicPerformanceTable() {
  const { data: analytics = [], isLoading } = useQuery({
    queryKey: ['admin', 'topic-analytics'],
    queryFn: () => analyticsService.getTopicAnalytics(),
    staleTime: 60_000,
  })

  const sorted = [...analytics].sort((a, b) => b.totalAttempts - a.totalAttempts)

  return (
    <Card>
      <CardHeader>
        <CardTitle className="text-base">Topic performance</CardTitle>
        <CardDescription>Average scores and attempt counts per topic</CardDescription>
      </CardHeader>
      <CardContent className="pt-0">
        {isLoading ? (
          <div className="space-y-3">
            {Array.from({ length: 5 }).map((_, i) => (
              <Skeleton key={i} className="h-12 w-full rounded-lg" />
            ))}
          </div>
        ) : sorted.length === 0 ? (
          <p className="py-8 text-center text-sm text-muted-foreground">No exam attempts recorded yet.</p>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead>
                <tr className="border-b border-(--color-border)">
                  <th className="pb-3 text-left font-medium text-muted-foreground">Topic</th>
                  <th className="pb-3 text-right font-medium text-muted-foreground">Attempts</th>
                  <th className="pb-3 text-right font-medium text-muted-foreground">Avg score</th>
                  <th className="pb-3 text-right font-medium text-muted-foreground">Avg time</th>
                  <th className="pb-3 text-right font-medium text-muted-foreground">Status</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-(--color-border)">
                {sorted.map((row) => {
                  const avgScore = Math.round(row.averageScore)
                  const avgMins = Math.floor(row.averageTimeSecs / 60)
                  const avgSecs = Math.round(row.averageTimeSecs % 60)
                  return (
                    <tr key={row.topicId} className="hover:bg-muted/30 transition-colors">
                      <td className="py-3 font-medium text-(--color-foreground)">{row.topicName}</td>
                      <td className="py-3 text-right text-muted-foreground">{row.totalAttempts}</td>
                      <td className={[
                        'py-3 text-right font-semibold',
                        avgScore >= 70 ? 'text-success' : avgScore >= 50 ? 'text-warning' : 'text-destructive',
                      ].join(' ')}>
                        {avgScore}%
                      </td>
                      <td className="py-3 text-right text-muted-foreground">
                        {row.averageTimeSecs > 0 ? `${avgMins}m ${avgSecs}s` : '—'}
                      </td>
                      <td className="py-3 text-right">
                        <Badge variant={avgScore >= 70 ? 'success' : avgScore >= 50 ? 'warning' : 'destructive'} className="text-xs">
                          {avgScore >= 70 ? 'Good' : avgScore >= 50 ? 'Fair' : 'Needs work'}
                        </Badge>
                      </td>
                    </tr>
                  )
                })}
              </tbody>
            </table>
          </div>
        )}
      </CardContent>
    </Card>
  )
}

// ─── Recent attempts ──────────────────────────────────────────────────────────

function RecentAttemptsTable() {
  const { data: attempts = [], isLoading } = useQuery({
    queryKey: ['admin', 'recent-attempts'],
    queryFn: () => analyticsService.getRecentAttempts(20),
    staleTime: 30_000,
  })

  return (
    <Card>
      <CardHeader>
        <CardTitle className="text-base">Recent attempts</CardTitle>
        <CardDescription>Latest 20 exam sessions</CardDescription>
      </CardHeader>
      <CardContent className="pt-0">
        {isLoading ? (
          <div className="space-y-3">
            {Array.from({ length: 5 }).map((_, i) => <Skeleton key={i} className="h-10 w-full rounded-lg" />)}
          </div>
        ) : attempts.length === 0 ? (
          <p className="py-8 text-center text-sm text-muted-foreground">No attempts yet.</p>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead>
                <tr className="border-b border-(--color-border)">
                  <th className="pb-3 text-left font-medium text-muted-foreground">User</th>
                  <th className="pb-3 text-left font-medium text-muted-foreground">Topic</th>
                  <th className="pb-3 text-right font-medium text-muted-foreground">Score</th>
                  <th className="pb-3 text-right font-medium text-muted-foreground">When</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-(--color-border)">
                {attempts.map((a) => {
                  const now = Date.now()
                  const diff = now - new Date(a.startedAt).getTime()
                  const mins = Math.floor(diff / 60000)
                  const hours = Math.floor(mins / 60)
                  const days = Math.floor(hours / 24)
                  const timeAgo = days > 0 ? `${days}d ago` : hours > 0 ? `${hours}h ago` : `${mins}m ago`

                  return (
                    <tr key={a.id} className="hover:bg-muted/30 transition-colors">
                      <td className="py-2.5 font-medium text-(--color-foreground)">{a.userName}</td>
                      <td className="py-2.5 text-muted-foreground truncate max-w-32">{a.topicName}</td>
                      <td className="py-2.5 text-right">
                        {a.scorePercentage !== null ? (
                          <span className={[
                            'font-semibold',
                            a.scorePercentage >= 70 ? 'text-success' : a.scorePercentage >= 50 ? 'text-warning' : 'text-destructive',
                          ].join(' ')}>
                            {Math.round(a.scorePercentage)}%
                          </span>
                        ) : (
                          <Badge variant="secondary" className="text-xs">In progress</Badge>
                        )}
                      </td>
                      <td className="py-2.5 text-right text-xs text-muted-foreground">{timeAgo}</td>
                    </tr>
                  )
                })}
              </tbody>
            </table>
          </div>
        )}
      </CardContent>
    </Card>
  )
}

// ─── Page ─────────────────────────────────────────────────────────────────────

function AdminAnalyticsPage() {
  const { data: stats, isLoading } = useQuery({
    queryKey: ['admin', 'dashboard-stats'],
    queryFn: () => analyticsService.getDashboardStats(),
    staleTime: 30_000,
  })

  return (
    <motion.div
      initial={{ opacity: 0, y: 12 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.3 }}
      className="space-y-6"
    >
      <div>
        <h1 className="text-2xl font-bold text-(--color-foreground)">Analytics</h1>
        <p className="mt-1 text-sm text-muted-foreground">
          Student performance, topic trends, and exam activity.
        </p>
      </div>

      <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
        <SummaryCard icon={TrendingUp} label="Total attempts" value={stats?.totalAttempts ?? 0} sub="Completed exams" isLoading={isLoading} />
        <SummaryCard icon={Target} label="Platform avg score" value={stats ? `${stats.averageScore}%` : '—'} sub="All completed exams" isLoading={isLoading} />
        <SummaryCard icon={Users} label="Active users" value={stats?.totalUsers ?? 0} sub="Registered students" isLoading={isLoading} />
        <SummaryCard icon={Clock} label="Active topics" value={stats?.activeTopics ?? 0} sub="Available for practice" isLoading={isLoading} />
      </div>

      <div className="grid gap-6 lg:grid-cols-2">
        <TopicPerformanceTable />
        <RecentAttemptsTable />
      </div>
    </motion.div>
  )
}

export { AdminAnalyticsPage }
