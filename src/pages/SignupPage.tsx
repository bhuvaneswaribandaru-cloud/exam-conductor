import { Link, useNavigate } from 'react-router-dom'
import { motion } from 'framer-motion'
import { SignupForm } from '@/features/auth/components/SignupForm'
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/Card'
import { ROUTES } from '@/constants/routes'

function SignupPage() {
  const navigate = useNavigate()

  const handleSuccess = () => {
    void navigate(ROUTES.DASHBOARD, { replace: true })
  }

  return (
    <motion.div
      initial={{ opacity: 0, y: 8 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.2 }}
    >
      <Card className="shadow-xl border-(--color-border)">
        <CardHeader className="pb-4">
          <CardTitle className="text-xl">Create your account</CardTitle>
          <CardDescription>
            Join thousands of learners. It&apos;s free!
          </CardDescription>
        </CardHeader>
        <CardContent>
          <SignupForm onSuccess={handleSuccess} />

          <p className="mt-5 text-center text-sm text-muted-foreground">
            Already have an account?{' '}
            <Link
              to={ROUTES.LOGIN}
              className="font-medium text-(--color-primary) hover:underline"
            >
              Sign in
            </Link>
          </p>
        </CardContent>
      </Card>
    </motion.div>
  )
}

export { SignupPage }
