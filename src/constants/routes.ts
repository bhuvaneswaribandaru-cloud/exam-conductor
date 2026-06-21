export const ROUTES = {
  // Public
  LOGIN: '/login',
  SIGNUP: '/signup',

  // Authenticated user
  DASHBOARD: '/dashboard',
  EXAM: '/exam',

  // Admin
  ADMIN: {
    ROOT: '/admin',
    DASHBOARD: '/admin/dashboard',
    QUESTIONS: '/admin/questions',
    EXCEL_IMPORT: '/admin/import',
    TOPICS: '/admin/topics',
    SUBTOPICS: '/admin/subtopics',
    RESOURCES: '/admin/resources',
    ANALYTICS: '/admin/analytics',
    REPORTS: '/admin/reports',
    USERS: '/admin/users',
    SETTINGS: '/admin/settings',
  },

  // Fallback
  NOT_FOUND: '*',
} as const
