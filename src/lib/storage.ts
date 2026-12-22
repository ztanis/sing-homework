// Some browsers deny even reading localStorage in private sessions.
export function readStorage(key: string) {
  try {
    return localStorage.getItem(key)
  } catch {
    return null
  }
}
