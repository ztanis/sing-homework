import { useState, useRef, useEffect } from 'react'
import { useI18n } from '../i18n'
import { choices, label, syllables } from '../lib/variations'
import { readPiece } from '../lib/music'
import type { Exercise, Variation, Piece } from '../types/exercise'
import { Score } from './Score'
import { Modal } from './Modal'

export function useCopy() {
  const { locale } = useI18n()
  return (en: string, uk: string) => (locale === 'uk' ? uk : en)
}

export function Guidance({ text }: { text: string }) {
  const c = useCopy()
  const ref = useRef<HTMLParagraphElement>(null)
  const [more, setMore] = useState(false)
  const [long, setLong] = useState(false)
  useEffect(() => {
    const node = ref.current!
    const observer = new ResizeObserver(() => {
      if (!more) setLong(node.scrollHeight > node.clientHeight)
    })
    observer.observe(node)
    return () => observer.disconnect()
  }, [text, more])
  return (
    <div>
      <p ref={ref} className={'whitespace-pre-line break-words ' + (more ? '' : 'line-clamp-2')}>
        {text}
      </p>
      {long && (
        <button className="link" aria-expanded={more} onClick={() => setMore(!more)}>
          {more ? c('Show less', 'Згорнути') : c('Show more', 'Показати більше')}
        </button>
      )}
    </div>
  )
}

export function Variations({
  exercise,
  piece,
  change,
  close,
}: {
  exercise: Exercise
  piece: Piece
  change: (e: Exercise) => void
  close: () => void
}) {
  const { t } = useI18n()
  const c = useCopy()
  const vs = choices(exercise)
  const [draft, setDraft] = useState<Variation>()
  const add = c('Add variation', 'Додати варіацію')
  const edit = c('Edit', 'Змінити')
  const def = c('Default', 'За замовчуванням')
  if (draft) {
    const preview = readPiece(piece, 0, syllables(draft))
    const duplicate = vs.some(
      (v) =>
        v.id !== draft.id &&
        [v.name, label(v, t)].some((name) => name.toLowerCase() === draft.name.trim().toLowerCase())
    )
    const valid = draft.name.trim() && !duplicate && (draft.mode !== 'custom' || draft.text?.trim())
    return (
      <Modal title={draft.id ? edit : add} close={() => setDraft(undefined)}>
        <form
          onSubmit={(event) => {
            event.preventDefault()
            if (!valid) return
            const v = {
              ...draft,
              name: draft.name.trim(),
              description: draft.description?.trim() || undefined,
              id: draft.id || crypto.randomUUID(),
              text: draft.mode === 'custom' ? draft.text?.trim() : undefined,
            }
            change({
              ...exercise,
              variations: draft.id ? vs.map((item) => (item.id === v.id ? v : item)) : [...vs, v],
            })
            setDraft(undefined)
          }}
        >
          <label>
            {c('Variation name', 'Назва варіації')}
            <input
              autoFocus
              value={draft.name}
              onChange={(e) => setDraft({ ...draft, name: e.target.value })}
            />
          </label>
          {duplicate && <p role="alert">{c('Choose a unique name', 'Виберіть унікальну назву')}</p>}
          <label>
            {t('modal.save.description')}
            <textarea
              value={draft.description ?? ''}
              onChange={(e) => setDraft({ ...draft, description: e.target.value })}
            />
          </label>
          <label>
            {c('Score lyrics', 'Текст під нотами')}
            <select
              value={draft.mode}
              onChange={(e) => setDraft({ ...draft, mode: e.target.value as Variation['mode'] })}
            >
              <option value="original">{t('original')}</option>
              <option value="custom">{c('Custom syllables', 'Власні склади')}</option>
              <option value="silent">{c('No syllables', 'Без складів')}</option>
            </select>
          </label>
          {draft.mode === 'custom' && (
            <label>
              {c('Syllables', 'Склади')}
              <input
                value={draft.text ?? ''}
                onChange={(e) => setDraft({ ...draft, text: e.target.value })}
              />
            </label>
          )}
          {preview.pitches.length > 0 && (
            <Score notes={preview.notes} lyrics={preview.lyrics} beat={-1} repeatBeat={-1} sung={null} />
          )}
          <button type="button" className="btn" onClick={() => setDraft(undefined)}>
            {c('Cancel', 'Скасувати')}
          </button>
          <button className="btn primary" disabled={!valid}>
            {t('modal.save.save')}
          </button>
        </form>
      </Modal>
    )
  }
  return (
    <Modal title={t('manage')} close={close}>
      {vs.map((v) => (
        <div key={v.id} className="row wrap">
          <label>
            <input
              type="radio"
              name="default"
              aria-label={def + ' ' + label(v, t)}
              checked={exercise.defaultVariationId === v.id}
              onChange={() => change({ ...exercise, defaultVariationId: v.id })}
            />{' '}
            {label(v, t)} {exercise.defaultVariationId === v.id && ' · ' + def}
          </label>
          <div className="pair">
            <button className="link" onClick={() => setDraft(v)}>
              {edit}
            </button>
            <button
              className="btn danger"
              disabled={exercise.defaultVariationId === v.id}
              onClick={() => change({ ...exercise, variations: vs.filter((item) => item.id !== v.id) })}
            >
              {c('Remove', 'Вилучити')}
            </button>
          </div>
        </div>
      ))}
      <button className="btn primary" onClick={() => setDraft({ name: '', id: '', mode: 'silent' })}>
        {add}
      </button>
    </Modal>
  )
}
