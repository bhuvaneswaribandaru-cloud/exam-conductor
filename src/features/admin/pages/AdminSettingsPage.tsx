import { useState } from 'react'
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query'
import { useForm } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import { z } from 'zod'
import { motion } from 'framer-motion'
import { Settings, Shield, Bot, Bell, Save } from 'lucide-react'
import { topicService } from '@/services/topicService'
import { useAuth } from '@/features/auth/hooks/useAuth'
import { useToast } from '@/hooks/useToast'
import { Button } from '@/components/ui/Button'
import { Input } from '@/components/ui/Input'
import { FormField } from '@/components/ui/FormField'
import { Switch } from '@/components/ui/Switch'
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/Card'
import { Badge } from '@/components/ui/Badge'
import { formatError } from '@/utils/errorFormatter'

// ─── Profile form ─────────────────────────────────────────────────────────────

const profileSchema = z.object({
  name: z.string().min(1, 'Name is required').max(80, 'Name too long'),
  email: z.string().email('Invalid email address'),
})

type ProfileFormData = z.infer<typeof profileSchema>

function ProfileSettings() {
  const { profile } = useAuth()
  const toast = useToast()

  const {
    register,
    handleSubmit,
    formState: { errors, isSubmitting, isDirty },
  } = useForm<ProfileFormData>({
    resolver: zodResolver(profileSchema),
    defaultValues: {
      name: profile?.name ?? '',
      email: profile?.email ?? '',
    },
  })

  const onSubmit = async (_data: ProfileFormData) => {
    await new Promise((r) => setTimeout(r, 400))
    toast.success('Profile updated (UI demo — Supabase Auth update requires server-side call)')
  }

  return (
    <Card>
      <CardHeader>
        <div className="flex items-center gap-3">
          <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-primary-50">
            <Shield className="h-4 w-4 text-(--color-primary)" />
          </div>
          <div>
            <CardTitle className="text-base">Admin profile</CardTitle>
            <CardDescription>Your account information</CardDescription>
          </div>
        </div>
      </CardHeader>
      <CardContent>
        <form onSubmit={handleSubmit(onSubmit)} className="space-y-4">
          <div className="grid gap-4 sm:grid-cols-2">
            <FormField label="Display name" htmlFor="settings-name" error={errors.name?.message} required>
              <Input id="settings-name" {...register('name')} error={!!errors.name} />
            </FormField>
            <FormField label="Email" htmlFor="settings-email" error={errors.email?.message} required>
              <Input id="settings-email" type="email" {...register('email')} error={!!errors.email} />
            </FormField>
          </div>
          <div className="flex items-center gap-2">
            <Badge variant="secondary">Role: {profile?.role}</Badge>
          </div>
          <Button type="submit" isLoading={isSubmitting} disabled={!isDirty} size="sm">
            <Save className="h-4 w-4" />
            Save profile
          </Button>
        </form>
      </CardContent>
    </Card>
  )
}

// ─── Topic defaults ───────────────────────────────────────────────────────────

function TopicDefaultsSettings() {
  const toast = useToast()
  const queryClient = useQueryClient()

  const { data: topics = [] } = useQuery({
    queryKey: ['topics'],
    queryFn: () => topicService.getAll(),
  })

  const bulkToggleMutation = useMutation({
    mutationFn: ({ isActive }: { isActive: boolean }) =>
      Promise.all(topics.map((t) => topicService.toggleActive(t.id, isActive))),
    onSuccess: (_data, vars) => {
      void queryClient.invalidateQueries({ queryKey: ['topics'] })
      toast.success(vars.isActive ? 'All topics activated' : 'All topics deactivated')
    },
    onError: (err) => toast.error('Failed to update topics', formatError(err)),
  })

  const activeCount = topics.filter((t) => t.isActive).length

  return (
    <Card>
      <CardHeader>
        <div className="flex items-center gap-3">
          <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-primary-50">
            <Settings className="h-4 w-4 text-(--color-primary)" />
          </div>
          <div>
            <CardTitle className="text-base">Topic management</CardTitle>
            <CardDescription>Bulk control over topic availability</CardDescription>
          </div>
        </div>
      </CardHeader>
      <CardContent className="space-y-4">
        <div className="flex items-center justify-between rounded-xl border border-(--color-border) p-4">
          <div>
            <p className="text-sm font-medium text-(--color-foreground)">Active topics</p>
            <p className="text-xs text-muted-foreground">{activeCount} of {topics.length} topics are active</p>
          </div>
          <Badge variant={activeCount > 0 ? 'success' : 'secondary'}>{activeCount} active</Badge>
        </div>
        <div className="flex gap-2">
          <Button
            variant="outline"
            size="sm"
            onClick={() => bulkToggleMutation.mutate({ isActive: true })}
            isLoading={bulkToggleMutation.isPending}
            disabled={topics.length === 0}
          >
            Activate all
          </Button>
          <Button
            variant="outline"
            size="sm"
            onClick={() => bulkToggleMutation.mutate({ isActive: false })}
            isLoading={bulkToggleMutation.isPending}
            disabled={topics.length === 0}
          >
            Deactivate all
          </Button>
        </div>
      </CardContent>
    </Card>
  )
}

// ─── AI settings ──────────────────────────────────────────────────────────────

function AISettings() {
  const [aiEnabled, setAiEnabled] = useState(true)
  const [feedbackEnabled, setFeedbackEnabled] = useState(true)
  const toast = useToast()

  const handleSave = () => {
    toast.success('AI settings saved')
  }

  return (
    <Card>
      <CardHeader>
        <div className="flex items-center gap-3">
          <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-primary-50">
            <Bot className="h-4 w-4 text-(--color-primary)" />
          </div>
          <div>
            <CardTitle className="text-base">AI assistant</CardTitle>
            <CardDescription>Controls for the AI study assistant experience</CardDescription>
          </div>
        </div>
      </CardHeader>
      <CardContent className="space-y-4">
        <div className="space-y-3">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-sm font-medium text-(--color-foreground)">Enable AI assistant</p>
              <p className="text-xs text-muted-foreground">Show the AI chat panel during exams</p>
            </div>
            <Switch checked={aiEnabled} onCheckedChange={setAiEnabled} aria-label="Enable AI assistant" />
          </div>
          <div className="flex items-center justify-between">
            <div>
              <p className="text-sm font-medium text-(--color-foreground)">Per-question feedback</p>
              <p className="text-xs text-muted-foreground">AI explains the correct answer after each question</p>
            </div>
            <Switch checked={feedbackEnabled} onCheckedChange={setFeedbackEnabled} disabled={!aiEnabled} aria-label="Per-question feedback" />
          </div>
        </div>

        <div className="rounded-xl border border-(--color-border) bg-muted/30 p-3">
          <p className="text-xs text-muted-foreground">
            AI features require a valid <code className="text-xs">VITE_ANTHROPIC_API_KEY</code> in your environment variables.
          </p>
        </div>

        <Button size="sm" onClick={handleSave}>
          <Save className="h-4 w-4" />
          Save AI settings
        </Button>
      </CardContent>
    </Card>
  )
}

// ─── Notifications ────────────────────────────────────────────────────────────

function NotificationSettings() {
  const [lowActivity, setLowActivity] = useState(false)

  return (
    <Card>
      <CardHeader>
        <div className="flex items-center gap-3">
          <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-primary-50">
            <Bell className="h-4 w-4 text-(--color-primary)" />
          </div>
          <div>
            <CardTitle className="text-base">Notifications</CardTitle>
            <CardDescription>Admin alert preferences</CardDescription>
          </div>
        </div>
      </CardHeader>
      <CardContent className="space-y-4">
        <div className="flex items-center justify-between">
          <div>
            <p className="text-sm font-medium text-(--color-foreground)">Low activity alert</p>
            <p className="text-xs text-muted-foreground">Alert when no attempts in 7 days</p>
          </div>
          <Switch checked={lowActivity} onCheckedChange={setLowActivity} aria-label="Low activity alert" />
        </div>
        <p className="text-xs text-muted-foreground">
          Notification delivery (email, Slack) requires server-side configuration.
        </p>
      </CardContent>
    </Card>
  )
}

// ─── Page ─────────────────────────────────────────────────────────────────────

function AdminSettingsPage() {
  return (
    <motion.div
      initial={{ opacity: 0, y: 12 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.3 }}
      className="space-y-6"
    >
      <div>
        <h1 className="text-2xl font-bold text-(--color-foreground)">Settings</h1>
        <p className="mt-1 text-sm text-muted-foreground">
          Manage your admin profile, topic defaults, and application settings.
        </p>
      </div>

      <div className="space-y-4">
        <ProfileSettings />
        <TopicDefaultsSettings />
        <AISettings />
        <NotificationSettings />
      </div>
    </motion.div>
  )
}

export { AdminSettingsPage }
