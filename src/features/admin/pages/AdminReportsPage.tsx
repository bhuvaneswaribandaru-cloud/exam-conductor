import { useState } from 'react'
import { useQuery } from '@tanstack/react-query'
import { motion } from 'framer-motion'
import { FileDown, Download, Loader2, CheckCircle2 } from 'lucide-react'
import * as XLSX from 'xlsx'
import { analyticsService } from '@/services/analyticsService'
import { Button } from '@/components/ui/Button'
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/Card'
import { Badge } from '@/components/ui/Badge'

// ─── Export helpers ───────────────────────────────────────────────────────────

type ExportStatus = 'idle' | 'running' | 'done'

function useExport() {
  const [status, setStatus] = useState<Record<string, ExportStatus>>({})

  const run = async (key: string, fn: () => Promise<void>) => {
    setStatus((s) => ({ ...s, [key]: 'running' }))
    await fn()
    setStatus((s) => ({ ...s, [key]: 'done' }))
    setTimeout(() => setStatus((s) => ({ ...s, [key]: 'idle' })), 2000)
  }

  return { status, run }
}

function ExportButton({ label, status, onClick }: { label: string; exportKey?: string; status: ExportStatus; onClick: () => void }) {
  return (
    <Button variant="outline" size="sm" onClick={onClick} disabled={status === 'running'}>
      {status === 'running' && <Loader2 className="h-4 w-4 animate-spin" />}
      {status === 'done' && <CheckCircle2 className="h-4 w-4 text-success" />}
      {status === 'idle' && <Download className="h-4 w-4" />}
      {label}
    </Button>
  )
}

// ─── Report card ──────────────────────────────────────────────────────────────

function ReportCard({
  icon: Icon,
  title,
  description,
  lastUpdated,
  children,
}: {
  icon: typeof FileDown
  title: string
  description: string
  lastUpdated?: string
  children: React.ReactNode
}) {
  return (
    <Card>
      <CardHeader>
        <div className="flex items-start justify-between gap-4">
          <div className="flex items-start gap-3">
            <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-primary-50">
              <Icon className="h-5 w-5 text-(--color-primary)" />
            </div>
            <div>
              <CardTitle className="text-base">{title}</CardTitle>
              <CardDescription className="mt-0.5">{description}</CardDescription>
            </div>
          </div>
          {lastUpdated && (
            <Badge variant="secondary" className="text-xs shrink-0">Live data</Badge>
          )}
        </div>
      </CardHeader>
      <CardContent className="pt-0">
        {children}
      </CardContent>
    </Card>
  )
}

// ─── Page ─────────────────────────────────────────────────────────────────────

function AdminReportsPage() {
  const { run, status } = useExport()

  const { data: stats } = useQuery({
    queryKey: ['admin', 'dashboard-stats'],
    queryFn: () => analyticsService.getDashboardStats(),
    staleTime: 30_000,
  })

  const exportTopicPerformance = () =>
    run('topic', async () => {
      const data = await analyticsService.getTopicAnalytics()
      const rows = data.map((t) => ({
        Topic: t.topicName,
        'Total Attempts': t.totalAttempts,
        'Average Score (%)': Math.round(t.averageScore * 10) / 10,
        'Average Time (seconds)': Math.round(t.averageTimeSecs),
      }))
      const ws = XLSX.utils.json_to_sheet(rows)
      ws['!cols'] = [{ wch: 30 }, { wch: 16 }, { wch: 20 }, { wch: 22 }]
      const wb = XLSX.utils.book_new()
      XLSX.utils.book_append_sheet(wb, ws, 'Topic Performance')
      XLSX.writeFile(wb, `topic_performance_${new Date().toISOString().slice(0, 10)}.xlsx`)
    })

  const exportUsers = () =>
    run('users', async () => {
      const users = await analyticsService.getAllUsers()
      const rows = users.map((u) => ({
        Name: u.name,
        Email: u.email,
        Role: u.role,
        'Total Attempts': u.totalAttempts,
        'Average Score (%)': u.averageScore,
        'Last Active': u.lastAttemptAt ? new Date(u.lastAttemptAt).toLocaleDateString() : '—',
      }))
      const ws = XLSX.utils.json_to_sheet(rows)
      ws['!cols'] = [{ wch: 28 }, { wch: 32 }, { wch: 10 }, { wch: 16 }, { wch: 18 }, { wch: 14 }]
      const wb = XLSX.utils.book_new()
      XLSX.utils.book_append_sheet(wb, ws, 'Users')
      XLSX.writeFile(wb, `users_${new Date().toISOString().slice(0, 10)}.xlsx`)
    })

  const exportRecentAttempts = () =>
    run('attempts', async () => {
      const attempts = await analyticsService.getRecentAttempts(500)
      const rows = attempts.map((a) => ({
        User: a.userName,
        Topic: a.topicName,
        'Score (%)': a.scorePercentage !== null ? Math.round(a.scorePercentage) : '',
        Status: a.status,
        Date: new Date(a.startedAt).toLocaleDateString(),
        Time: new Date(a.startedAt).toLocaleTimeString(),
      }))
      const ws = XLSX.utils.json_to_sheet(rows)
      ws['!cols'] = [{ wch: 24 }, { wch: 24 }, { wch: 12 }, { wch: 12 }, { wch: 14 }, { wch: 12 }]
      const wb = XLSX.utils.book_new()
      XLSX.utils.book_append_sheet(wb, ws, 'Attempts')
      XLSX.writeFile(wb, `attempts_${new Date().toISOString().slice(0, 10)}.xlsx`)
    })

  return (
    <motion.div
      initial={{ opacity: 0, y: 12 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.3 }}
      className="space-y-6"
    >
      <div>
        <h1 className="text-2xl font-bold text-(--color-foreground)">Reports</h1>
        <p className="mt-1 text-sm text-muted-foreground">
          Export exam data and performance summaries as Excel files.
        </p>
      </div>

      {/* Platform summary */}
      {stats && (
        <div className="rounded-xl border border-(--color-border) bg-(--color-card) p-5">
          <p className="text-sm font-medium text-(--color-foreground) mb-3">Platform snapshot</p>
          <div className="grid grid-cols-2 gap-4 sm:grid-cols-4 text-center">
            {[
              { label: 'Questions', value: stats.totalQuestions },
              { label: 'Topics', value: stats.activeTopics },
              { label: 'Users', value: stats.totalUsers },
              { label: 'Avg score', value: `${stats.averageScore}%` },
            ].map(({ label, value }) => (
              <div key={label}>
                <p className="text-xl font-bold text-(--color-foreground)">{value}</p>
                <p className="text-xs text-muted-foreground">{label}</p>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Report cards */}
      <div className="space-y-4">
        <ReportCard
          icon={FileDown}
          title="Topic performance report"
          description="Average scores, attempt counts, and time statistics for every topic."
          lastUpdated="live"
        >
          <div className="flex items-center justify-between">
            <p className="text-sm text-muted-foreground">Columns: Topic, Attempts, Avg Score, Avg Time</p>
            <ExportButton
              label="Export .xlsx"
              exportKey="topic"
              status={status['topic'] ?? 'idle'}
              onClick={exportTopicPerformance}
            />
          </div>
        </ReportCard>

        <ReportCard
          icon={FileDown}
          title="User activity report"
          description="All registered users with their total attempts, average score, and last active date."
          lastUpdated="live"
        >
          <div className="flex items-center justify-between">
            <p className="text-sm text-muted-foreground">Columns: Name, Email, Role, Attempts, Avg Score, Last Active</p>
            <ExportButton
              label="Export .xlsx"
              exportKey="users"
              status={status['users'] ?? 'idle'}
              onClick={exportUsers}
            />
          </div>
        </ReportCard>

        <ReportCard
          icon={FileDown}
          title="Exam attempts log"
          description="Full log of recent exam sessions with scores, users, and timestamps."
          lastUpdated="live"
        >
          <div className="flex items-center justify-between">
            <p className="text-sm text-muted-foreground">Columns: User, Topic, Score, Status, Date, Time</p>
            <ExportButton
              label="Export .xlsx"
              exportKey="attempts"
              status={status['attempts'] ?? 'idle'}
              onClick={exportRecentAttempts}
            />
          </div>
        </ReportCard>
      </div>
    </motion.div>
  )
}

export { AdminReportsPage }
