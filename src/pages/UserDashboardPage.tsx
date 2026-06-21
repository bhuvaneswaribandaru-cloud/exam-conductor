import { useQuery } from '@tanstack/react-query'
import { motion } from 'framer-motion'
import { BookOpen, TrendingUp, Clock, Award, ChevronRight, Play } from 'lucide-react'
import { Link } from 'react-router-dom'
import { useAuth } from '@/features/auth/hooks/useAuth'
import { analyticsService } from '@/services/analyticsService'
import { topicService } from '@/services/topicService'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/Card'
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
}: {
  icon: typeof BookOpen
  label: string
  value: string | number
  description: string
  isLoading?: boolean
}) {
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
          <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-xl bg-primary-50">
            <Icon className="h-6 w-6 text-(--color-primary)" aria-hidden="true" />
          </div>
        </div>
      </CardContent>
    </Card>
  )
}

// ─── Page ─────────────────────────────────────────────────────────────────────

function UserDashboardPage() {
  const { profile } = useAuth()

  const greeting = (() => {
    const hour = new Date().getHours()
    if (hour < 12) return 'Good morning'
    if (hour < 17) return 'Good afternoon'
    return 'Good evening'
  })()

  const { data: userProgress, isLoading: progressLoading } = useQuery({
    queryKey: ['user-progress', profile?.userId],
    queryFn: () => analyticsService.getUserProgress(profile!.userId),
    enabled: !!profile?.userId,
    staleTime: 30_000,
  })

  const { data: topics = [], isLoading: topicsLoading } = useQuery({
    queryKey: ['topics', 'active'],
    queryFn: () => topicService.getActive(),
    staleTime: 60_000,
  })

  const masteredTopics = userProgress?.topicsAttempted ?? 0

  return (
    <motion.div
      initial={{ opacity: 0, y: 12 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.3 }}
      className="space-y-6"
    >
      {/* Welcome header */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold text-(--color-foreground)">
            {greeting}, {profile?.name?.split(' ')[0] ?? 'Learner'}!
          </h1>
          <p className="mt-1 text-sm text-muted-foreground">
            Ready to practice and sharpen your skills today?
          </p>
        </div>
        <Button asChild>
          <Link to={ROUTES.EXAM}>
            <Play className="h-4 w-4" />
            Start practice
          </Link>
        </Button>
      </div>

      {/* Stats overview */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <StatCard
          icon={BookOpen}
          label="Total Attempts"
          value={userProgress?.totalAttempts ?? 0}
          description="Exams completed"
          isLoading={progressLoading}
        />
        <StatCard
          icon={TrendingUp}
          label="Average Score"
          value={userProgress?.averageScore ? `${Math.round(userProgress.averageScore)}%` : '—'}
          description="Across all topics"
          isLoading={progressLoading}
        />
        <StatCard
          icon={Clock}
          label="Topics Practiced"
          value={masteredTopics}
          description="Unique topics attempted"
          isLoading={progressLoading}
        />
        <StatCard
          icon={Award}
          label="Last Active"
          value={
            userProgress?.lastAttemptAt
              ? new Date(userProgress.lastAttemptAt).toLocaleDateString([], { month: 'short', day: 'numeric' })
              : '—'
          }
          description="Most recent exam"
          isLoading={progressLoading}
        />
      </div>

      {/* Available topics */}
      <div className="space-y-3">
        <div className="flex items-center justify-between">
          <h2 className="font-semibold text-(--color-foreground)">Available topics</h2>
          <Button asChild variant="ghost" size="sm">
            <Link to={ROUTES.EXAM}>View all</Link>
          </Button>
        </div>

        {topicsLoading ? (
          <div className="space-y-2">
            {Array.from({ length: 3 }).map((_, i) => (
              <Skeleton key={i} className="h-16 w-full rounded-xl" />
            ))}
          </div>
        ) : topics.length === 0 ? (
          <Card>
            <CardContent className="py-8 text-center text-sm text-muted-foreground">
              No exam topics are available yet. Check back soon!
            </CardContent>
          </Card>
        ) : (
          <div className="space-y-2">
            {topics.slice(0, 5).map((topic) => (
              <Link key={topic.id} to={ROUTES.EXAM}>
                <div className="flex items-center gap-4 rounded-xl border border-(--color-border) bg-(--color-card) p-4 hover:border-(--color-primary) hover:shadow-sm transition-all">
                  <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg bg-primary-50">
                    <BookOpen className="h-5 w-5 text-(--color-primary)" />
                  </div>
                  <div className="flex-1 min-w-0">
                    <p className="font-medium text-(--color-foreground) truncate">{topic.name}</p>
                    {topic.description && (
                      <p className="text-xs text-muted-foreground truncate">{topic.description}</p>
                    )}
                  </div>
                  <div className="flex items-center gap-2 shrink-0">
                    <Badge variant="secondary" className="text-xs">{topic.questionsPerAttempt} Qs</Badge>
                    <ChevronRight className="h-4 w-4 text-muted-foreground" />
                  </div>
                </div>
              </Link>
            ))}
          </div>
        )}
      </div>

      {/* Quick action card */}
      {userProgress?.totalAttempts === 0 && (
        <Card>
          <CardHeader>
            <CardTitle className="text-base">Get started</CardTitle>
          </CardHeader>
          <CardContent className="pt-0 space-y-3">
            <p className="text-sm text-muted-foreground">
              Your AI study assistant will present exam questions conversationally, explain answers, and help you improve over time.
            </p>
            <Button asChild>
              <Link to={ROUTES.EXAM}>
                <Play className="h-4 w-4" />
                Start your first session
              </Link>
            </Button>
          </CardContent>
        </Card>
      )}
    </motion.div>
  )
}

export { UserDashboardPage }
