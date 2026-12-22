import { lazy, Suspense, useState } from 'react'
import { useAuth } from './auth/AuthContext'
import LandingPage from './components/LandingPage'
import { readStorage } from './lib/storage'

const MusicNotation = lazy(() => import('./components/MusicNotation'))

export default function App() {
  const { user, loading } = useAuth()
  // Once practice starts, the workspace handles homepage visits without losing drafts.
  const [entry] = useState(() => new URL(location.href))
  const query = entry.searchParams
  const practiceLink = entry.hash && !['#steps', '#people'].includes(entry.hash)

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
