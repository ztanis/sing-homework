import { useEffect, useState, useRef } from 'react'
import { createPortal } from 'react-dom'
import { PlusIcon } from '@heroicons/react/24/outline'
import { useI18n } from '../i18n'
import { presetNames } from '../lib/presets'
import {
  deleteList,
  ownedLists,
  resolveList,
  saveList,
  shortcuts,
  storageKey,
  type OwnerList,
  type PracticeList,
  type Shortcut,
} from '../lib/lists'
import type { Exercise } from '../types/exercise'
import type { useExercises } from './useExercises'
import { Modal } from './Modal'
import { useCopy } from './Variations'

type Props = {
  library: ReturnType<typeof useExercises>
  presets: Exercise[]
  query: string
  token?: string
  position?: number
  scrollTop?: number
  select: (list: PracticeList, index: number, scrollTop?: number) => void
  browse: () => void
  close: () => void
  header?: HTMLDivElement | null
  visible?: boolean
  onAvailabilityChange?: (available: boolean) => void
  moreSearchResults?: (found: boolean) => void
}
export function Lists({
  library,
  presets,
  query,
  token,
  position,
  scrollTop,
  select,
  browse,
  close,
  header,
  visible = true,
  onAvailabilityChange,
  moreSearchResults,
}: Props) {
  const c = useCopy()
  const { t } = useI18n()
  const [mine, setMine] = useState<OwnerList[]>([])
  const [recent, setRecent] = useState(shortcuts)
  const [draft, setDraft] = useState<OwnerList>()
  const [filter, setFilter] = useState('')
  const [list, setList] = useState<PracticeList>()
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')
  const [notice, setNotice] = useState('')
  const [attempt, retry] = useState(0)
  const current = useRef<HTMLButtonElement>(null)
  const all = [...library.items, ...presets]
  const byId = new Map(all.map((e) => [e.id, e]))
  const find = (id: string) => byId.get(id)
  const unavailable = c('Exercise unavailable', 'Вправа недоступна')
  const failed = c('Could not load lists', 'Не вдалося завантажити списки')
  const missing = c('List unavailable', 'Список недоступний')
  const forget = c('Remove from this browser', 'Видалити з цього браузера')
  const edit = c('Edit list', 'Змінити список')
  const create = c('New list', 'Новий список')
  const uid = library.user?.id
  function remember(rows: Shortcut[]) {
    setRecent(rows)
    try {
      localStorage.setItem(storageKey, JSON.stringify(rows))
    } catch {
      setNotice(
        c(
          'Browser storage unavailable. Bookmark this link.',
          'Сховище недоступне. Додайте посилання до закладок.'
        )
      )
    }
  }
  useEffect(() => {
    let active = true
    setError('')
    if (token !== undefined) {
      setList(undefined)
      setBusy(true)
      resolveList(token, presets)
        .then((result) => {
          if (!active) return
          if (!result) {
            setError(missing)
            return
          }
          setList(result)
          if (result.owner) return
          const items = shortcuts()
          if (!items.some((s) => s.token === token))
            setNotice(c('Added to Shared lists', 'Додано до спільних списків'))
          const titles = result.rows.flatMap((e) => (e ? presetNames(e) : []))
          remember([{ token, name: result.name, titles }, ...items.filter((s) => s.token !== token)])
        })
        .catch(() => {
          if (active) setError(failed)
        })
        .finally(() => {
          if (active) setBusy(false)
        })
    } else if (uid) {
      ownedLists()
        .then((rows) => {
          if (active) setMine(rows)
        })
        .catch(() => {
          if (active) setError(failed)
        })
    }
    return () => {
      active = false
    }
  }, [uid, token, attempt, presets])
  useEffect(() => {
    const row = current.current
    if (!list || !row) return
    const sheet = row.closest('.sheet')
    if (sheet && scrollTop !== undefined) sheet.scrollTop = scrollTop
    row.focus()
  }, [list, scrollTop])
  const matches = (names: string[]) => names.some((n) => n.toLowerCase().includes(query.trim().toLowerCase()))
  const owners = mine.filter(
    (l) =>
      !query.trim() ||
      matches([
        l.name,
        ...l.members.flatMap((id) => {
          const e = find(id)
          return e ? presetNames(e) : []
        }),
      ])
  )
  const shared = recent.filter(
    (l) => !mine.some((m) => m.share_id === l.token) && matches([l.name, ...l.titles])
  )
  const found = !!(owners.length || shared.length)
  useEffect(() => {
    moreSearchResults?.(found)
  }, [found, moreSearchResults])
  const available = mine.length + recent.length > 0
  useEffect(() => {
    onAvailabilityChange?.(available)
  }, [available, onAvailabilityChange])
  const [openToken, setOpenToken] = useState<string>()
  const feedback = (
    <>
      {notice && <p role="status">{notice}</p>}
      {error && (
        <p role="alert">
          {error}{' '}
          {error === failed && (
            <button className="link" onClick={() => retry(attempt + 1)}>
              {c('Retry', 'Повторити')}
            </button>
          )}
        </p>
      )}
    </>
  )
  function removeShortcut(id: string) {
    remember(recent.filter((s) => s.token !== id))
  }
  if (token !== undefined) {
    const first = list?.rows.findIndex(Boolean) ?? -1
    return (
      <Modal title={list?.name ?? t('app.exercises')} close={close}>
        {busy && <p role="status">{t('auth.working')}</p>}
        {feedback}
        {error === missing && recent.some((s) => s.token === token) && (
          <button className="link" onClick={() => removeShortcut(token)}>
            {forget}
          </button>
        )}
        {list && (
          <>
            <div className="row">
              <span>
                {t('app.exercises')} · {list.rows.length}
              </span>
              <button className="btn primary" disabled={first < 0} onClick={() => select(list, first)}>
                {c('Start practice', 'Почати практику')}
              </button>
            </div>
            {first < 0 && <p>{c('No exercises are available.', 'Немає доступних вправ.')}</p>}
            {list.rows.map((e, i) => (
              <div className="row entry" key={i}>
                <button
                  ref={position === i ? current : undefined}
                  disabled={!e}
                  onClick={(event) => select(list, i, event.currentTarget.closest('.sheet')?.scrollTop)}
                >
                  {i + 1}. {e ? e.name : unavailable}
                </button>
              </div>
            ))}
          </>
        )}
        <button className="link" onClick={browse}>
          {t('app.exercises')}
        </button>
      </Modal>
    )
  }
  if (openToken !== undefined)
    return (
      <Lists
        {...{ library, presets, query, select, close }}
        token={openToken}
        browse={() => setOpenToken(undefined)}
      />
    )
  async function commit(remove = false) {
    if (!draft) return
    setBusy(true)
    setError('')
    try {
      if (remove) {
        await deleteList(draft.id)
        removeShortcut(draft.share_id)
        setMine(mine.filter((l) => l.id !== draft.id))
        setDraft(undefined)
      } else {
        const saved = await saveList(draft)
        setMine([saved, ...mine.filter((l) => l.id !== saved.id)])
        if (!draft.id) browse()
        setDraft(saved)
        setNotice(c('List saved.', 'Список збережено.'))
      }
    } catch {
      setError(
        c(
          'Changes failed. Check your connection and try again.',
          'Помилка. Перевірте з’єднання та повторіть спробу.'
        )
      )
    } finally {
      setBusy(false)
    }
  }
  const blank = { id: '', share_id: '', name: '', members: [] }
  const changed =
    draft && JSON.stringify(draft) !== JSON.stringify(mine.find((l) => l.id === draft.id) ?? blank)
  function start(row: OwnerList) {
    setNotice('')
    setError('')
    setFilter('')
    setDraft(row)
  }
  if (draft) {
    const members = draft.members
    const update = (ids: string[]) => {
      setDraft({ ...draft, members: ids })
      setNotice('')
    }
    const link = location.origin + location.pathname + '#list=' + draft.share_id
    function move(i: number, by: number) {
      const ids = [...members]
      ids.splice(i + by, 0, ...ids.splice(i, 1))
      update(ids)
      setNotice(c('Moved to position ', 'Переміщено на позицію ') + (i + by + 1))
    }
    return (
      <Modal
        title={draft.id ? edit : create}
        busy={busy || library.busy}
        close={() => {
          if (!changed || confirm(c('Discard list changes?', 'Відхилити зміни списку?'))) {
            setDraft(undefined)
            setError('')
            setNotice('')
          }
        }}
      >
        <fieldset disabled={busy || library.busy} className="list-editor">
          <label>
            {c('List name', 'Назва списку')}
            <input
              value={draft.name}
              onChange={(e) => {
                setNotice('')
                setDraft({ ...draft, name: e.target.value })
              }}
            />
          </label>
          {members.map((id, i) => {
            const e = find(id)
            const name = e ? e.name : unavailable
            return (
              <div key={id} className="row wrap">
                <span>
                  {i + 1}. {name}
                </span>
                <div className="pair">
                  <button
                    className="btn"
                    aria-label={c('Move up ', 'Перемістити вгору ') + name}
                    disabled={!i}
                    onClick={() => move(i, -1)}
                  >
                    ↑
                  </button>
                  <button
                    className="btn"
                    aria-label={c('Move down ', 'Перемістити вниз ') + name}
                    disabled={i === members.length - 1}
                    onClick={() => move(i, 1)}
                  >
                    ↓
                  </button>
                  <button
                    className="btn"
                    aria-label={c('Remove ', 'Вилучити ') + name}
                    onClick={() => update(members.filter((m) => m !== id))}
                  >
                    ×
                  </button>
                </div>
              </div>
            )
          })}
          {feedback}
          <div className="pair wrap">
            <button
              className="btn primary"
              disabled={!changed || !draft.name.trim() || !members.length || members.some((id) => !find(id))}
              onClick={() => commit()}
            >
              {c('Save list', 'Зберегти список')}
            </button>
            {draft.id && (
              <button
                className="btn danger"
                onClick={() => {
                  if (
                    confirm(
                      c(
                        'Delete list? The link will stop working. Exercises will remain.',
                        'Видалити список? Посилання перестане діяти. Вправи залишаться.'
                      )
                    )
                  )
                    void commit(true)
                }}
              >
                {c('Delete list', 'Видалити список')}
              </button>
            )}
          </div>
          {draft.id && !changed && (
            <>
              <p>
                {c(
                  'Anyone with this link can practice and see saved updates. Avoid student details in titles.',
                  'Усі з посиланням бачать вправи та оновлення. Не вказуйте дані учнів у назвах.'
                )}
              </p>
              <input
                readOnly
                value={link}
                aria-label={c('List link', 'Посилання на список')}
                onFocus={(e) => e.target.select()}
              />
              <button
                className="btn"
                onClick={async () => {
                  try {
                    await navigator.clipboard.writeText(link)
                    setNotice(c('Copied', 'Скопійовано'))
                  } catch {
                    setNotice(
                      c('Select the link and copy it manually.', 'Виберіть і скопіюйте посилання вручну.')
                    )
                  }
                }}
              >
                {c('Copy list link', 'Скопіювати посилання на список')}
              </button>
            </>
          )}
          <h3>{c('Add exercises', 'Додати вправи')}</h3>
          <input
            type="search"
            aria-label={t('search') + ' · ' + create}
            placeholder={t('search')}
            value={filter}
            onChange={(e) => setFilter(e.target.value)}
          />
          {all
            .filter((e) => presetNames(e).some((name) => name.toLowerCase().includes(filter.trim().toLowerCase())))
            .map((e) =>
              e.source === 'memory' ? (
                <div className="row" key={e.id}>
                  {e.name}
                  <button
                    className="link"
                    onClick={async () => {
                      if (!confirm(t('saveToCloud') + ' · ' + e.name + '?')) return
                      const saved = await library.change(e)
                      if (saved) update([...members, saved.id])
                      else setError(c('Upload failed', 'Не вдалося завантажити'))
                    }}
                  >
                    {t('saveToCloud')}
                  </button>
                </div>
              ) : (
                <label key={e.id}>
                  <input
                    type="checkbox"
                    checked={members.includes(e.id)}
                    onChange={(event) =>
                      update(event.target.checked ? [...members, e.id] : members.filter((id) => id !== e.id))
                    }
                  />{' '}
                  {e.name}
                </label>
              )
            )}
        </fieldset>
      </Modal>
    )
  }
  if (!visible) {
    return (
      <>
        {feedback}
        {uid && !available && (
          <button className="link" aria-label={create} onClick={() => start(blank)}>＋ {create}</button>
        )}
      </>
    )
  }
  return (
    <>
      {feedback}
      {uid && (!query.trim() || owners.length > 0) && (
        <section>
          {header &&
            createPortal(
              <button className="btn primary" aria-label={create} onClick={() => start(blank)}>
                <PlusIcon />
                {c('New list', 'Новий список')}
              </button>,
              header
            )}
          {owners.length > 0 && <h3>{c('My lists', 'Мої списки')}</h3>}
          {owners.map((l) => (
            <div key={l.id} className="row entry">
              <button onClick={() => setOpenToken(l.share_id)}>{l.name}</button>
              <button className="link" onClick={() => start(l)}>
                {edit}
              </button>
            </div>
          ))}
        </section>
      )}
      {shared.length > 0 && (
        <section>
          <h3>{c('Shared lists', 'Спільні списки')}</h3>
          {shared.map((l) => (
            <div key={l.token} className="row entry wrap">
              <button onClick={() => setOpenToken(l.token)}>{l.name}</button>
              <button className="link" onClick={() => removeShortcut(l.token)}>
                {forget}
              </button>
            </div>
          ))}
        </section>
      )}
    </>
  )
}
