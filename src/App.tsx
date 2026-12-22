import { lazy, Suspense } from 'react'
import { useAuth } from './auth/AuthContext'
import LandingPage from './components/LandingPage'
import { readStorage } from './lib/storage'

const MusicNotation = lazy(() => import('./components/MusicNotation'))

export default function App() {
  const { user, loading } = useAuth()
  const query = new URLSearchParams(location.search)
  const practiceLink = location.hash && !['#steps', '#people'].includes(location.hash)

  if (!practiceLink && !query.has('practice')) {
    if (query.has('welcome')) return <LandingPage />
    if (!user && !readStorage('currentExercise')) return loading ? null : <LandingPage />
  }

  return (
    <Suspense fallback={null}>
      <MusicNotation />
    </Suspense>
  )
}
