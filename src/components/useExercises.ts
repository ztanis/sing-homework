import { readStorage } from '../lib/storage'
import { useState, useEffect } from 'react'
import { useAuth } from '../auth/AuthContext'
import { deleteUserExercise, fetchUserExercises, upsertUserExercise } from '../lib/exercisesApi'
import { formatSupabaseError } from '../lib/errors'
import { validate } from '../lib/variations'
import { normalize } from '../lib/music'
import type { Exercise } from '../types/exercise'

function localExercises(): Exercise[] {
  return JSON.parse(readStorage('exercises') || '[]')
    .filter((e: Exercise) => e.source !== 'cloud')
    .map((e: Exercise) => normalize(e, ''))
}

export function useExercises() {
  const { user } = useAuth()
  const [items, setItems] = useState(localExercises)
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')
  useEffect(() => {
    let active = true
    setError('')
    setItems(localExercises())
    setBusy(!!user)
    if (user) {
      fetchUserExercises()
        .then((rows) => {
          if (active) setItems([...rows.map((row) => normalize(row, '')), ...localExercises()])
        })
        .catch((e) => {
          if (active) setError(formatSupabaseError(e))
        })
        .finally(() => {
          if (active) setBusy(false)
        })
    }
    return () => {
      active = false
    }
  }, [user?.id])

  async function change(ex: Exercise, remove = false) {
    setBusy(true)
    setError('')
    try {
      if (!remove) validate(ex)
      let saved = ex
      if (remove) {
        if (ex.source === 'cloud') {
          if (!user) throw new Error('Sign in to delete')
          await deleteUserExercise(ex.id)
        }
      } else if (user) {
        saved = normalize(await upsertUserExercise(user.id, ex), '')
      }
      const updated = items.filter((item) => item.id !== saved.id)
      if (!remove) updated.unshift(saved)
      if (saved.source === 'memory') {
        localStorage.setItem('exercises', JSON.stringify(updated.filter((item) => item.source === 'memory')))
      }
      setItems(updated)
      return saved
    } catch (e) {
      setError(formatSupabaseError(e))
    } finally {
      setBusy(false)
    }
  }
  return { items, busy, error, change, user }
}
