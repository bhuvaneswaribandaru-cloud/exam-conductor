import { useState } from 'react'
import { useQuery } from '@tanstack/react-query'
import { motion } from 'framer-motion'
import { Users, Search, Download, TrendingUp, BookOpen } from 'lucide-react'
import * as XLSX from 'xlsx'
import { analyticsService } from '@/services/analyticsService'
import { useDebounce } from '@/hooks/useDebounce'
import { Button } from '@/components/ui/Button'
import { Input } from '@/components/ui/Input'
import { Badge } from '@/components/ui/Badge'
import { Card, CardContent } from '@/components/ui/Card'
import { Skeleton } from '@/components/ui/Skeleton'
import { EmptyState } from '@/components/ui/EmptyState'

// ─── Helpers ──────────────────────────────────────────────────────────────────

function formatDate(iso: string | null): string {
  if (!iso) return '—'
  return new Date(iso).toLocaleDateString([], { year: 'numeric', month: 'short', day: 'numeric' })
}

function exportToExcel(users: ReturnType<typeof useUserRows>['data']) {
  if (!users || users.length === 0) return
  const rows = users.map((u) => ({
    Name: u.name,
    Email: u.email,
    Role: u.role,
    'Total Attempts': u.totalAttempts,
    'Average Score (%)': u.averageScore,
    'Last Active': formatDate(u.lastAttemptAt),
  }))
  const ws = XLSX.utils.json_to_sheet(rows)
  ws['!cols'] = [{ wch: 28 }, { wch: 32 }, { wch: 10 }, { wch: 16 }, { wch: 18 }, { wch: 16 }]
  const wb = XLSX.utils.book_new()
  XLSX.utils.book_append_sheet(wb, ws, 'Users')
  XLSX.writeFile(wb, `users_${new Date().toISOString().slice(0, 10)}.xlsx`)
}

function useUserRows() {
  return useQuery({
    queryKey: ['admin', 'all-users'],
    queryFn: () => analyticsService.getAllUsers(),
    staleTime: 30_000,
  })
}

// ─── Page ─────────────────────────────────────────────────────────────────────

function AdminUsersPage() {
  const [search, setSearch] = useState('')
  const debouncedSearch = useDebounce(search, 250)
  const { data: users = [], isLoading } = useUserRows()

  const filtered = users.filter((u) => {
    const q = debouncedSearch.toLowerCase()
    return !q || u.name.toLowerCase().includes(q) || u.email.toLowerCase().includes(q)
  })

  return (
    <motion.div
      initial={{ opacity: 0, y: 12 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.3 }}
      className="space-y-6"
    >
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold text-(--color-foreground)">Users</h1>
          <p className="mt-1 text-sm text-muted-foreground">
            Registered students and their exam activity.
          </p>
        </div>
        <Button
          variant="outline"
          onClick={() => exportToExcel(users)}
          disabled={users.length === 0}
        >
          <Download className="h-4 w-4" />
          Export
        </Button>
      </div>

      {/* Summary cards */}
      <div className="grid grid-cols-2 gap-3 sm:grid-cols-3">
        <Card>
          <CardContent className="py-4">
            <p className="text-xs text-muted-foreground">Total users</p>
            <p className="text-xl font-bold text-(--color-foreground)">{isLoading ? '—' : users.length}</p>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="py-4">
            <p className="text-xs text-muted-foreground">Active (≥1 attempt)</p>
            <p className="text-xl font-bold text-(--color-foreground)">
              {isLoading ? '—' : users.filter((u) => u.totalAttempts > 0).length}
            </p>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="py-4">
            <p className="text-xs text-muted-foreground">Platform avg score</p>
            <p className="text-xl font-bold text-(--color-foreground)">
              {isLoading ? '—' : (() => {
                const active = users.filter((u) => u.totalAttempts > 0)
                if (active.length === 0) return '—'
                return `${Math.round(active.reduce((s, u) => s + u.averageScore, 0) / active.length)}%`
              })()}
            </p>
          </CardContent>
        </Card>
      </div>

      {/* Search */}
      <div className="relative max-w-sm">
        <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
        <Input
          placeholder="Search users…"
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          className="pl-9"
          aria-label="Search users"
        />
      </div>

      {/* Table */}
      {isLoading ? (
        <div className="space-y-2">
          {Array.from({ length: 6 }).map((_, i) => <Skeleton key={i} className="h-14 w-full rounded-xl" />)}
        </div>
      ) : filtered.length === 0 ? (
        <EmptyState
          icon={<Users className="h-7 w-7" />}
          title={search ? 'No users found' : 'No users yet'}
          description={search ? `No users match "${search}".` : 'Users will appear here once they register.'}
        />
      ) : (
        <div className="overflow-x-auto rounded-xl border border-(--color-border)">
          <table className="w-full text-sm">
            <thead className="border-b border-(--color-border) bg-muted/40">
              <tr>
                <th className="px-4 py-3 text-left font-medium text-muted-foreground">User</th>
                <th className="px-4 py-3 text-right font-medium text-muted-foreground">Attempts</th>
                <th className="px-4 py-3 text-right font-medium text-muted-foreground">Avg score</th>
                <th className="px-4 py-3 text-right font-medium text-muted-foreground">Last active</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-(--color-border) bg-(--color-card)">
              {filtered.map((user) => (
                <tr key={user.id} className="hover:bg-muted/20 transition-colors">
                  <td className="px-4 py-3">
                    <div className="flex items-center gap-3">
                      <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-muted text-xs font-bold text-(--color-foreground)">
                        {user.name.charAt(0).toUpperCase()}
                      </div>
                      <div>
                        <p className="font-medium text-(--color-foreground)">{user.name}</p>
                        <p className="text-xs text-muted-foreground">{user.email}</p>
                      </div>
                    </div>
                  </td>
                  <td className="px-4 py-3 text-right">
                    <div className="flex items-center justify-end gap-1 text-muted-foreground">
                      <BookOpen className="h-3.5 w-3.5" />
                      <span>{user.totalAttempts}</span>
                    </div>
                  </td>
                  <td className="px-4 py-3 text-right">
                    {user.totalAttempts > 0 ? (
                      <div className="flex items-center justify-end gap-1">
                        <TrendingUp className={[
                          'h-3.5 w-3.5',
                          user.averageScore >= 70 ? 'text-success' : user.averageScore >= 50 ? 'text-warning' : 'text-destructive',
                        ].join(' ')} />
                        <span className={[
                          'font-semibold',
                          user.averageScore >= 70 ? 'text-success' : user.averageScore >= 50 ? 'text-warning' : 'text-destructive',
                        ].join(' ')}>
                          {user.averageScore}%
                        </span>
                      </div>
                    ) : (
                      <Badge variant="secondary" className="text-xs">No attempts</Badge>
                    )}
                  </td>
                  <td className="px-4 py-3 text-right text-xs text-muted-foreground">
                    {formatDate(user.lastAttemptAt)}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </motion.div>
  )
}

export { AdminUsersPage }
