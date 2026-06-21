import { useQuery } from '@tanstack/react-query'
import { motion } from 'framer-motion'
import {
  HelpCircle, Users, TrendingUp, BookOpen,
  FileSpreadsheet, CheckCircle2, Clock, BarChart3,
} from 'lucide-react'
import { Link } from 'react-router-dom'
import { useAuth } from '@/features/auth/hooks/useAuth'
import { analyticsService } from '@/services/analyticsService'
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/Card'
import { Button } from '@/components/ui/Button'
import { Badge } from '@/components/ui/Badge'
import { Skeleton } from '@/components/ui/Skeleton'
import { ROUTES } from '@/constants/routes'

// ─── Stat card ────────────────────────────────────────────────────────────────

function StatCard({
  icon: Icon,
  label,
  value,
  description,
  isLoading,
  color = 'primary',
}: {
  icon: typeof HelpCircle
  label: string
  value: string | number
  description: string
  isLoading?: boolean
  color?: 'primary' | 'success' | 'warning' | 'info'
}) {
  const colorMap = {
    primary: 'bg-primary-50 text-(--color-primary)',
    success: 'bg-success/10 text-success',
    warning: 'bg-warning/10 text-warning',
    info: 'bg-muted text-muted-foreground',
  }

  return (
    <Card>
      <CardContent className="pt-6">
        <div className="flex items-center justify-between">
          <div className="flex-1">
            <p className="text-sm text-muted-foreground">{label}</p>
            {isLoading ? (
              <Skeleton className="mt-1 h-8 w-16" />
            ) : (
              <p className="mt-1 text-2xl font-bold text-(--color-foreground)">{value}</p>
            )}
            <p className="mt-0.5 text-xs text-muted-foreground">{description}</p>
          </div>
          <div className={`flex h-12 w-12 shrink-0 items-center justify-center rounded-xl ${colorMap[color]}`}>
            <Icon className="h-6 w-6" aria-hidden="true" />
          </div>
        </div>
      </CardContent>
    </Card>
  )
}

// ─── Recent attempts ──────────────────────────────────────────────────────────

function formatTimeAgo(isoString: string): string {
  const diff = Date.now() - new Date(isoString).getTime()
  const mins = Math.floor(diff / 60000)
  if (mins < 1) return 'just now'
  if (mins < 60) return `${mins}m ago`
  const hours = Math.floor(mins / 60)
  if (hours < 24) return `${hours}h ago`
  const days = Math.floor(hours / 24)
  return `${days}d ago`
}

function RecentActivity() {
  const { data: attempts = [], isLoading } = useQuery({
    queryKey: ['admin', 'recent-attempts'],
    queryFn: () => analyticsService.getRecentAttempts(8),
    staleTime: 30_000,
  })

  return (
    <Card>
      <CardHeader>
        <CardTitle className="text-base flex items-center gap-2">
          <Clock className="h-4 w-4 text-muted-foreground" />
          Recent Activity
        </CardTitle>
        <CardDescription>Latest exam attempts across all users</CardDescription>
      </CardHeader>
      <CardContent className="pt-0">
        {isLoading ? (
          <div className="space-y-3">
            {Array.from({ length: 4 }).map((_, i) => (
              <div key={i} className="flex items-center gap-3">
                <Skeleton className="h-8 w-8 rounded-full" />
                <div className="flex-1">
                  <Skeleton className="h-3.5 w-32 mb-1" />
                  <Skeleton className="h-3 w-20" />
                </div>
                <Skeleton className="h-5 w-12" />
              </div>
            ))}
          </div>
        ) : attempts.length === 0 ? (
          <p className="py-6 text-center text-sm text-muted-foreground">
            No exam attempts yet.
          </p>
        ) : (
          <div className="space-y-3">
            {attempts.map((attempt) => (
              <div key={attempt.id} className="flex items-center gap-3">
                <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-muted text-xs font-semibold text-(--color-foreground)">
                  {attempt.userName.charAt(0).toUpperCase()}
                </div>
                <div className="flex-1 min-w-0">
                  <p className="text-sm font-medium text-(--color-foreground) truncate">{attempt.userName}</p>
                  <p className="text-xs text-muted-foreground truncate">{attempt.topicName}</p>
                </div>
                <div className="flex flex-col items-end gap-0.5 shrink-0">
                  {attempt.scorePercentage !== null ? (
                    <Badge
                      variant={attempt.scorePercentage >= 70 ? 'success' : attempt.scorePercentage >= 50 ? 'warning' : 'destructive'}
                      className="text-xs"
                    >
                      {Math.round(attempt.scorePercentage)}%
                    </Badge>
                  ) : (
                    <Badge variant="secondary" className="text-xs">In progress</Badge>
                  )}
                  <span className="text-xs text-muted-foreground">{formatTimeAgo(attempt.startedAt)}</span>
                </div>
              </div>
            ))}
          </div>
        )}
      </CardContent>
    </Card>
  )
}

// ─── Top topics ───────────────────────────────────────────────────────────────

function TopTopics() {
  const { data: analytics = [], isLoading } = useQuery({
    queryKey: ['admin', 'topic-analytics'],
    queryFn: () => analyticsService.getTopicAnalytics(),
    staleTime: 60_000,
  })

  const sorted = [...analytics].sort((a, b) => b.totalAttempts - a.totalAttempts).slice(0, 5)

  return (
    <Card>
      <CardHeader>
        <CardTitle className="text-base flex items-center gap-2">
          <BarChart3 className="h-4 w-4 text-muted-foreground" />
          Top Topics
        </CardTitle>
        <CardDescription>Most attempted topics by students</CardDescription>
      </CardHeader>
      <CardContent className="pt-0">
        {isLoading ? (
          <div className="space-y-3">
            {Array.from({ length: 4 }).map((_, i) => (
              <div key={i} className="flex items-center gap-3">
                <Skeleton className="h-4 w-4" />
                <div className="flex-1">
                  <Skeleton className="h-3.5 w-28 mb-1" />
                  <Skeleton className="h-2 w-full rounded-full" />
                </div>
                <Skeleton className="h-3.5 w-10" />
              </div>
            ))}
          </div>
        ) : sorted.length === 0 ? (
          <p className="py-6 text-center text-sm text-muted-foreground">
            No topic data yet.
          </p>
        ) : (
          <div className="space-y-4">
            {sorted.map((topic, i) => {
              const maxAttempts = sorted[0].totalAttempts
              const pct = maxAttempts > 0 ? (topic.totalAttempts / maxAttempts) * 100 : 0
              return (
                <div key={topic.topicId} className="space-y-1.5">
                  <div className="flex items-center justify-between text-sm">
                    <div className="flex items-center gap-2">
                      <span className="text-xs font-bold text-muted-foreground w-4">{i + 1}</span>
                      <span className="font-medium text-(--color-foreground) truncate">{topic.topicName}</span>
                    </div>
                    <div className="flex items-center gap-3 shrink-0">
                      <span className="text-xs text-muted-foreground">{topic.totalAttempts} attempts</span>
                      <span className={[
                        'text-xs font-semibold',
                        topic.averageScore >= 70 ? 'text-success' : topic.averageScore >= 50 ? 'text-warning' : 'text-destructive',
                      ].join(' ')}>
                        {Math.round(topic.averageScore)}% avg
                      </span>
                    </div>
                  </div>
                  <div className="h-1.5 w-full rounded-full bg-muted overflow-hidden">
                    <div
                      className="h-full rounded-full bg-(--color-primary) transition-all"
                      style={{ width: `${pct}%` }}
                    />
                  </div>
                </div>
              )
            })}
          </div>
        )}
      </CardContent>
    </Card>
  )
}

// ─── Page ─────────────────────────────────────────────────────────────────────

function AdminDashboardPage() {
  const { profile } = useAuth()

  const { data: stats, isLoading: statsLoading } = useQuery({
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
      {/* Header */}
      <div>
        <h1 className="text-2xl font-bold text-(--color-foreground)">Admin Dashboard</h1>
        <p className="mt-1 text-sm text-muted-foreground">
          Welcome back, {profile?.name ?? 'Administrator'}. Here's a snapshot of your exam platform.
        </p>
      </div>

      {/* Stats grid */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <StatCard
          icon={HelpCircle}
          label="Active Questions"
          value={stats?.totalQuestions ?? 0}
          description="Questions in the bank"
          isLoading={statsLoading}
          color="primary"
        />
        <StatCard
          icon={BookOpen}
          label="Active Topics"
          value={stats?.activeTopics ?? 0}
          description="Available exam topics"
          isLoading={statsLoading}
          color="success"
        />
        <StatCard
          icon={Users}
          label="Registered Users"
          value={stats?.totalUsers ?? 0}
          description="Total student accounts"
          isLoading={statsLoading}
          color="warning"
        />
        <StatCard
          icon={TrendingUp}
          label="Exam Attempts"
          value={stats?.totalAttempts ?? 0}
          description={`Avg score: ${stats?.averageScore ?? 0}%`}
          isLoading={statsLoading}
          color="info"
        />
      </div>

      {/* Activity + Topics */}
      <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
        <RecentActivity />
        <TopTopics />
      </div>

      {/* Quick actions */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
        <Card>
          <CardHeader>
            <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-primary-50 mb-2">
              <FileSpreadsheet className="h-5 w-5 text-(--color-primary)" aria-hidden="true" />
            </div>
            <CardTitle className="text-base">Import Questions</CardTitle>
            <CardDescription>Bulk-import questions from Excel or CSV files.</CardDescription>
          </CardHeader>
          <CardContent className="pt-0">
            <Button asChild size="sm" variant="secondary">
              <Link to={ROUTES.ADMIN.EXCEL_IMPORT}>Go to Import</Link>
            </Button>
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-primary-50 mb-2">
              <HelpCircle className="h-5 w-5 text-(--color-primary)" aria-hidden="true" />
            </div>
            <CardTitle className="text-base">Manage Questions</CardTitle>
            <CardDescription>View, edit, and organize your question bank.</CardDescription>
          </CardHeader>
          <CardContent className="pt-0">
            <Button asChild size="sm" variant="secondary">
              <Link to={ROUTES.ADMIN.QUESTIONS}>View Questions</Link>
            </Button>
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-primary-50 mb-2">
              <CheckCircle2 className="h-5 w-5 text-(--color-primary)" aria-hidden="true" />
            </div>
            <CardTitle className="text-base">View Analytics</CardTitle>
            <CardDescription>Explore student performance and progress trends.</CardDescription>
          </CardHeader>
          <CardContent className="pt-0">
            <Button asChild size="sm" variant="secondary">
              <Link to={ROUTES.ADMIN.ANALYTICS}>View Analytics</Link>
            </Button>
          </CardContent>
        </Card>
      </div>
    </motion.div>
  )
}

export { AdminDashboardPage }
