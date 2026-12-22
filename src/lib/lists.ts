import { supabase } from './supabase'
import { decodeVariants, isUuid } from './exercisesApi'
import { normalize } from './music'
import type { Exercise } from '../types/exercise'

export type OwnerList = { id: string; name: string; share_id: string; members: string[] }
export type PracticeList = { owner: boolean; name: string; token: string; rows: (Exercise | undefined)[] }
export type Shortcut = { token: string; name: string; titles: string[] }
export const storageKey = 'sharedLists'
export function shortcuts(): Shortcut[] {
  try {
    const rows = JSON.parse(localStorage.getItem(storageKey) ?? '[]')
    return rows.filter(
      (s: Shortcut) => s && isUuid(s.token) && typeof s.name === 'string' && Array.isArray(s.titles)
    )
  } catch {
    return []
  }
}
function client() {
  if (!supabase) throw Error('Supabase unavailable')
  return supabase
}
const columns = 'id,name,share_id,members'
export async function ownedLists() {
  const { data, error } = await client().from('exercise_lists').select(columns).order('name')
  if (error) throw error
  return data as OwnerList[]
}
export async function saveList(list: OwnerList) {
  const values = { name: list.name.trim(), members: list.members }
  const table = client().from('exercise_lists')
  const { data, error } = await (list.id ? table.update(values).eq('id', list.id) : table.insert(values))
    .select(columns)
    .single()
  if (error) throw error
  return data as OwnerList
}
export async function deleteList(id: string) {
  const { error } = await client().from('exercise_lists').delete().eq('id', id).select('id').single()
  if (error) throw error
}
type Member = Pick<Exercise, 'name' | 'pieces' | 'description'> & {
  variants: Parameters<typeof decodeVariants>[0]
}
export async function resolveList(token: string, presets: Exercise[]): Promise<PracticeList | undefined> {
  if (!isUuid(token)) return
  const { data, error } = await client().rpc('shared_list', { link_id: token })
  if (error) throw error
  if (!data) return
  const rows = data.members.map((item: string | Member | null, i: number) => {
    if (!item) return
    if (typeof item === 'string') return presets.find((p) => p.id === item)
    return normalize(
      {
        id: 'list:' + token + ':' + i,
        source: 'cloud',
        name: item.name,
        description: item.description,
        pieces: item.pieces,
        ...decodeVariants(item.variants),
      },
      ''
    )
  })
  return { owner: data.owner === true, name: data.name, token, rows }
}
