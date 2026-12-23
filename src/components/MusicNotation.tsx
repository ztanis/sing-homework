import LandingPage from './LandingPage'
import { readStorage } from '../lib/storage'
import { Lists } from './Lists'
import { PresetLibrary } from './PresetLibrary'
import type { PracticeList } from '../lib/lists'
import { Variations, VariationVideo, Guidance, useCopy } from './Variations'
import { choices, selected, syllables, label } from '../lib/variations'
import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { BackwardIcon, ForwardIcon, PlayIcon, StopIcon } from '@heroicons/react/24/solid'
import { Cog6ToothIcon, MicrophoneIcon, MinusIcon, PlusIcon, TrashIcon } from '@heroicons/react/24/outline'
import { useI18n } from '../i18n'
import { blankPiece, content, download, normalize, range, readPiece, transpose } from '../lib/music'
import { localizePreset, presetNames, presetsFor } from '../lib/presets'
import { fetchSharedExercise } from '../lib/exercisesApi'
import type { Exercise, Piece } from '../types/exercise'
import { Score } from './Score'
import { PitchHistory, usePitchHistory } from './PitchHistory'
import { MicTest } from './MicTest'
import { Modal } from './Modal'
import { Wave } from './Wave'
import { WorkspaceHeader, Banner } from './WorkspaceHeader'
import { beatDuration, usePlayer } from './usePlayer'
import { useExercises } from './useExercises'

type Panel =
  | 'list'
  | 'library'
  | 'save'
  | 'details'
  | 'copy'
  | 'share'
  | 'delete'
  | 'mic'
  | 'help'
  | 'variants'
  | 'replace'
const speeds = [0.25, 0.5, 0.75, 1, 1.25, 1.5, 1.75, 2]
const slug = (e: Exercise) => e.id.replace(/^preset:/, '')
function settings(hash: URLSearchParams, exercise: Exercise) {
  const variant = hash.get('variation') ?? (hash.has('variant') ? 'legacy-' + hash.get('variant') : undefined)
  const shift = Number(hash.get('transpose'))
  const speed = Number(hash.get('speed'))
  return {
    variant: selected(exercise, variant).id,
    shift: Number.isInteger(shift) && Math.abs(shift) <= 12 ? shift : 0,
    speed: speeds.includes(speed) ? speed : 1,
    auto: hash.get('autoPlay') === '1',
    pauseToRepeat: hash.get('pauseToRepeat') === '1',
    pitchDetection: hash.get('pitchDetection') !== '0',
    lower: hash.get('octaveLower') === '1',
  }
}

function time(seconds: number) {
  const n = Math.round(seconds)
  return Math.floor(n / 60) + ':' + String(n % 60).padStart(2, '0')
}

export default function MusicNotation() {
  const { t, locale } = useI18n()
  const library = useExercises()
  const player = usePlayer()
  const [welcome, setWelcome] = useState(false)
  const workspaceUrl = useRef(location.href)

  function showHome() {
    player.stop()
    workspaceUrl.current = location.href
    history.pushState(null, '', '?welcome')
    setWelcome(true)
    window.scrollTo(0, 0)
  }

  function resume() {
    history.pushState(null, '', workspaceUrl.current)
    setWelcome(false)
    window.scrollTo(0, 0)
  }
  const pitchHistory = usePitchHistory()
  const [initial] = useState(() => new URLSearchParams(location.hash.slice(1)))
  const [linkState, setLinkState] = useState(
    !initial.has('list') && initial.has('shared') ? 'loading' : 'ready'
  )
  const [shared, setShared] = useState<Exercise>()
  const presets = useMemo(() => presetsFor(locale), [locale])
  const linked = (hash: URLSearchParams) => presets.find((e) => slug(e) === hash.get('exercise'))
  const defaultPreset = presets.find((e) => e.id === 'preset:1-2-3-4-5-4-3-2-1') ?? presets[0]
  const [working, setExercise] = useState<Exercise>(() => {
    const stored = readStorage('currentExercise')
    return linked(initial) ?? (stored ? normalize(JSON.parse(stored), t('app.newExercise')) : defaultPreset)
  })
  const exercise = useMemo(() => localizePreset(working, locale), [working, locale])
  const [prefs, setPrefs] = useState(() => settings(initial, exercise))
  const { speed, lower, auto, pauseToRepeat, pitchDetection, shift, variant } = prefs
  const [editing, setEditing] = useState(() => !exercise.pieces[0].noteInput.trim())
  const [settingsOpen, setSettingsOpen] = useState(false)
  const [index, setIndex] = useState(0)
  const [panel, setPanel] = useState<Panel | null>(initial.has('list') ? 'list' : null)
  const [context, setContext] = useState<{ list: PracticeList; index: number; scrollTop?: number }>()
  const [hasLists, setHasLists] = useState(false)
  const [listMatches, setListMatches] = useState(false)
  const [listToken, setListToken] = useState(initial.get('list') ?? '')
  const nextExercise = context?.list.rows.findIndex((e, i) => i > context.index && !!e) ?? -1
  function selectList(list: PracticeList, i: number, scrollTop?: number) {
    const row = list.rows[i]
    if (row) replace(row, false, undefined, { list, index: i, scrollTop })
  }
  function returnToList() {
    if (context) {
      setListToken(context.list.token)
      open('list')
    }
  }

  const [libraryTab, setLibraryTab] = useState(() => {
    const saved = readStorage('libraryTab')
    return saved === 'lists' || saved === 'mine' || saved === 'presets' ? saved : undefined
  })
  const [actions, setActions] = useState<Exercise>()
  const [listHeader, setListHeader] = useState<HTMLDivElement | null>(null)
  const [recent, setRecent] = useState<string[]>(() => {
    try {
      const ids = JSON.parse(readStorage('recentExercises') ?? '[]')
      return Array.isArray(ids) ? ids : []
    } catch {
      return []
    }
  })
  function rememberExercise(id: string) {
    const ids = [id, ...recent.filter((item) => item !== id)].slice(0, 50)
    setRecent(ids)
    try {
      localStorage.setItem('recentExercises', JSON.stringify(ids))
    } catch {
      // Keep session ordering if browser storage is disabled.
    }
  }
  const personal = useMemo(() => {
    const order = new Map(recent.map((id, i) => [id, i]))
    return [...library.items].sort(
      (a, b) => (order.get(a.id) ?? recent.length) - (order.get(b.id) ?? recent.length)
    )
  }, [library.items, recent])
  const results = useRef<HTMLDivElement>(null)
  const [query, setQuery] = useState('')
  const [name, setName] = useState('')
  const [description, setDescription] = useState('')
  const [step, setStep] = useState(0)
  const [copies, setCopies] = useState(1)
  const c = useCopy()
  const [remove, setRemove] = useState<Exercise>()
  const [undo, setUndo] = useState<{ pieces: Piece[]; index: number }>()
  const [message, setMessage] = useState('')
  const [copied, setCopied] = useState(false)
  const pending = useRef<() => void>()
  const notesField = useRef<HTMLInputElement>(null)
  const file = useRef<HTMLInputElement>(null)
  const { pieces } = exercise
  const variants = useMemo(() => choices(exercise), [exercise])
  const activeVariation = selected(exercise, variant)
  const preset = presets.find((e) => e.id === exercise.id)
  const fromLink = shared && shared.id === exercise.id ? shared : undefined
  const owned = library.items.find((e) => e.id === exercise.id)
  const original = preset ?? fromLink ?? owned
  const dirty = useMemo(
    () =>
      original
        ? content(original) !== content(exercise)
        : pieces.length > 1 ||
          !!(
            pieces[0].noteInput ||
            pieces[0].lyricsInput ||
            variants.length > 1 ||
            variants[0].id !== 'original' ||
            variants[0].description ||
            variants[0].mode !== 'original' ||
            variants[0].name !== 'Original lyrics' ||
            exercise.description ||
            exercise.name !== t('app.newExercise')
          ),
    [original, exercise, pieces, variants, t]
  )
  const cloudId = fromLink?.shareId ?? (library.user && owned?.source === 'cloud' ? owned.shareId : undefined)
  const shareable = !dirty && !!(preset || cloudId)
  const saveToCloud = !!library.user && exercise.source === 'memory'
  const saveLabel = saveToCloud
    ? t('saveToCloud')
    : preset || fromLink
    ? t('saveCopy')
    : original
    ? t('saveChanges')
    : t('modal.save.save')
  const scores = useMemo(
    () =>
      pieces.map((p) => readPiece(p, editing ? 0 : shift, editing ? undefined : syllables(activeVariation))),
    [pieces, editing, shift, activeVariation]
  )
  const piece = pieces[index]
  const score = scores[index]
  const playable = score.pitches.length > 0
  const nextId = Math.max(...pieces.map((p) => p.id)) + 1
  const close = useCallback(() => {
    setPanel(null)
    pending.current = undefined
    setMessage('')
  }, [])
  const open = (next: Panel) => {
    player.stop()
    setMessage('')
    setCopied(false)
    setPanel(next)
  }
  function updatePrefs(patch: Partial<typeof prefs>) {
    player.stop()
    setPrefs({ ...prefs, ...patch })
  }
  // Keep the requested destination until the user saves, discards or cancels.
  function replace(
    next: Exercise,
    edit = false,
    playback = { ...prefs, variant: selected(next).id },
    destination?: typeof context
  ) {
    const apply = () => {
      player.stop()
      if (library.items.some((item) => item.id === next.id)) rememberExercise(next.id)
      setContext(destination)
      if (next.id.startsWith('list:')) setShared(next)
      setExercise(next)
      setPrefs(playback)
      setIndex(0)
      setEditing(edit)
      setSettingsOpen(false)
      setUndo(undefined)
      close()
      requestAnimationFrame(() => {
        window.scrollTo(0, 0)
        if (edit) notesField.current?.focus()
      })
    }
    if (dirty) {
      pending.current = apply
      open('replace')
    } else apply()
  }

  useEffect(() => {
    const id = initial.get('shared')
    if (id === null || initial.has('list')) return
    let active = true
    fetchSharedExercise(id)
      .then((row) => {
        if (!active) return
        const next = normalize(row, '')
        setShared(next)
        setExercise(next)
        setPrefs(settings(initial, next))
        setEditing(false)
        setLinkState('ready')
      })
      .catch(() => {
        if (active) setLinkState('error')
      })
    return () => {
      active = false
    }
  }, [initial])

  useEffect(() => {
    if (linkState === 'ready' && !fromLink) {
      try {
        localStorage.setItem('currentExercise', JSON.stringify(exercise))
      } catch {
        /* Practice remains available without storage. */
      }
    }
  }, [exercise, linkState, fromLink])

  const practiceUrl = new URL(location.pathname, location.origin)
  if (shareable) {
    const params = new URLSearchParams()
    if (cloudId) params.set('shared', cloudId)
    else params.set('exercise', slug(exercise))
    if (variant !== exercise.defaultVariationId) params.set('variation', variant)
    if (speed !== 1) params.set('speed', String(speed))
    if (shift) params.set('transpose', String(shift))
    if (auto) params.set('autoPlay', '1')
    if (pauseToRepeat) params.set('pauseToRepeat', '1')
    if (pauseToRepeat && !pitchDetection) params.set('pitchDetection', '0')
    if (lower) params.set('octaveLower', '1')
    practiceUrl.hash = params.toString()
  } else practiceUrl.hash = ''
  // Keep the teacher's private workspace separate from the student URL.
  const hash =
    panel === 'list'
      ? '#list=' + encodeURIComponent(listToken)
      : context
      ? '#list=' + context.list.token
      : preset || fromLink
      ? practiceUrl.hash
      : ''
  useEffect(() => {
    if (!welcome && linkState === 'ready' && location.hash !== hash) {
      history.replaceState(null, '', location.pathname + location.search + hash)
    }
  }, [hash, linkState, panel, welcome])
  useEffect(() => {
    function onHistoryChange() {
      const home = new URLSearchParams(location.search).has('welcome')
      if (home && !welcome) player.stop()
      setWelcome(home)
    }
    function navigate(event: HashChangeEvent) {
      // Returning from home restores the mounted exercise, not a fresh preset.
      if (new URL(event.oldURL).searchParams.has('welcome') ||
          new URL(event.newURL).searchParams.has('welcome')) return
      const hash = new URLSearchParams(location.hash.slice(1))
      if (hash.has('list')) {
        setListToken(hash.get('list')!)
        open('list')
        return
      }
      if (hash.has('shared') || linkState !== 'ready') {
        location.reload()
        return
      }
      const next = linked(hash)
      if (next) replace(next, false, settings(hash, next))
    }
    window.addEventListener('popstate', onHistoryChange)
    window.addEventListener('hashchange', navigate)
    return () => {
      window.removeEventListener('popstate', onHistoryChange)
      window.removeEventListener('hashchange', navigate)
    }
  })

  useEffect(() => {
    // Follow auto play inside the list without scrolling the player off the page.
    const current = document.querySelector<HTMLElement>('.sequence [aria-current=true]')
    const list = current?.parentElement
    if (!current || !list) return
    const top = current.offsetTop
    if (top < list.scrollTop || top + current.offsetHeight > list.scrollTop + list.clientHeight) {
      list.scrollTop = top - list.clientHeight / 2
    }
  }, [index])

  function select(i: number) {
    player.stop()
    setIndex(i)
    if (window.innerWidth <= 900) document.querySelector('.workspace')?.scrollIntoView()
  }
  function changePieces(updated: Piece[], i = index) {
    player.stop()
    setExercise({ ...exercise, pieces: updated })
    setIndex(i)
    setUndo(undefined)
  }
  function input(patch: Partial<Piece>) {
    changePieces(pieces.map((p, i) => (i === index ? { ...p, ...patch } : p)))
  }
  function copy() {
    const added = Array.from({ length: copies }, (_, i) => ({
      ...piece,
      id: nextId + i,
      noteInput: score.notes.map((n) => transpose(n, step * (i + 1))).join(' '),
    }))
    if (added.some((p) => readPiece(p).invalid >= 0)) {
      setMessage(t('outside'))
      return
    }
    const updated = [...pieces]
    updated.splice(index + 1, 0, ...added)
    changePieces(updated, index + 1)
    close()
  }
  function details(action: 'save' | 'details') {
    setName(exercise.name)
    setDescription(exercise.description ?? '')
    open(action)
  }
  async function save() {
    if (!name.trim()) return
    const draft = { ...exercise, name: name.trim(), description: description.trim() || undefined }
    if (panel === 'details') {
      setExercise(draft)
      close()
      return
    }
    const fresh = preset || fromLink || (!library.user && exercise.source === 'cloud')
    const result = await library.change({
      ...draft,
      id: fresh ? Date.now().toString() : exercise.id,
      createdAt: fresh ? Date.now() : exercise.createdAt,
      shareId: fresh ? undefined : draft.shareId,
      source: fresh ? 'memory' : exercise.source,
    })
    if (!result) return
    if (pending.current) return pending.current()
    rememberExercise(result.id)
    setExercise(result)
    setEditing(false)
    setUndo(undefined)
    close()
    setMessage(t('saved'))
  }
  async function importFile(selected: File) {
    try {
      const raw = JSON.parse(await selected.text())
      if (
        typeof raw?.name !== 'string' ||
        !raw.name.trim() ||
        !Array.isArray(raw.pieces) ||
        !raw.pieces.length ||
        raw.pieces.some(
          (p: Piece & { notes?: unknown }) => typeof p?.noteInput !== 'string' && !Array.isArray(p?.notes)
        )
      ) {
        throw new Error()
      }
      replace(
        normalize(
          {
            ...raw,
            id: String(Date.now()),
            source: 'memory',
            createdAt: Date.now(),
            pieces: raw.pieces.map((p: Piece, i: number) => ({ ...p, id: i + 1 })),
          },
          ''
        )
      )
    } catch {
      setMessage(t('badFile'))
    }
  }
  const piano = (
    <label className="piano">
      {t('piano')}
      <select value={Number(lower)} onChange={(e) => updatePrefs({ lower: e.target.value === '1' })}>
        <option value="0">{t('written')}</option>
        <option value="1">{t('lower')}</option>
      </select>
    </label>
  )
  const play = (
    <button
      className={'btn ' + (editing ? '' : 'primary play')}
      disabled={!playable || player.status === 'loading'}
      onClick={() => {
        if (player.playing) return player.stop()
        if (player.status === 'error') return player.retry()
        const playSequence = auto && !editing
        const queue = scores.slice(index, playSequence ? undefined : index + 1)
        void player.play(
          queue.map((s) => s.pitches),
          { speed, lower, pauseToRepeat: playSequence && pauseToRepeat, pitchDetection },
          (i) => setIndex(index + i),
          (i) => pitchHistory.start(exercise.name, index + i + 1, queue[i].pitches)
        )
      }}
    >
      {player.playing ? <StopIcon /> : <PlayIcon />}
      {player.playing
        ? t('piece.stop')
        : player.status === 'loading'
        ? t('preparing')
        : player.status === 'error'
        ? t('retry')
        : editing
        ? t('preview')
        : t('piece.play')}
    </button>
  )
  const tabs = (['mine', 'lists', 'presets'] as const).filter(
    (key) => key === 'presets' || (key === 'mine' ? personal.length > 0 : hasLists)
  )
  const tab = tabs.find((key) => key === libraryTab) ?? (personal.length ? 'mine' : 'presets')
  const search = query.trim().toLowerCase()
  function chooseTab(next: 'mine' | 'lists' | 'presets') {
    setLibraryTab(next)
    setQuery('')
    try {
      localStorage.setItem('libraryTab', next)
    } catch {
      // The selection still lasts for this session.
    }
  }
  useEffect(() => {
    if (results.current) results.current.scrollTop = 0
  }, [tab, search])
  const groups =
    panel === 'library'
      ? [
          { key: 'mine', name: t('mine'), items: personal },
          { key: 'presets', name: t('presets'), items: presets },
        ]
          .filter((g) => search || (tab === 'mine' && g.key === 'mine'))
          .map((g) => ({
            ...g,
            items: search
              ? g.items.filter((e) => presetNames(e).some((name) => name.toLowerCase().includes(search)))
              : g.items,
          }))
      : []
  function addExercise() {
    if (welcome) resume()
    replace(normalize({}, t('app.newExercise')), true)
  }

  useEffect(() => {
    const url = new URL(location.href)
    if (!url.searchParams.has('practice') || !url.searchParams.has('new')) return
    url.searchParams.delete('new')
    history.replaceState(null, '', url)
    addExercise()
  }, [])

  if (welcome) return <LandingPage resume={resume} addExercise={addExercise} />
  if (linkState === 'loading') return <main role="status">{t('openingLink')}</main>
  if (linkState === 'error')
    return (
      <main>
        <p role="alert">{t('unavailable')}</p>
        <a className="btn" href={location.pathname}>
          Sing Homework
        </a>
      </main>
    )
  return (
    <div lang={locale}>
      <WorkspaceHeader
        home={showHome}
        editing={editing}
        changeMode={(edit) => {
          player.stop()
          setEditing(edit)
          setMessage('')
        }}
        library={() => {
          setQuery('')
          open('library')
        }}
        save={() => details('save')}
        saveLabel={saveLabel}
        saveToCloud={saveToCloud}
        share={shareable ? () => open('share') : undefined}
        piano={piano}
      />
      <main>
        {context && (
          <nav className="row wrap mb-3">
            <button className="link" onClick={returnToList}>
              {c('Back to ', 'Назад до ') + context.list.name}
            </button>
            <span>
              {context.index + 1} / {context.list.rows.length}
            </span>
            {!editing && index === pieces.length - 1 && nextExercise >= 0 && (
              <button className="btn" onClick={() => selectList(context.list, nextExercise)}>
                {c('Next exercise', 'Наступна вправа')}
              </button>
            )}
          </nav>
        )}
        <Banner
          title={exercise.name}
          description={exercise.description}
          tag={
            t('exercise.tag.' + exercise.source) +
            (dirty ? ' · ' + t('unsaved') : '')
          }
          edit={editing ? () => details('details') : undefined}
        />
        {!editing && !shareable && !saveToCloud && (
          <p className="mt-3">{t(library.user ? 'saveBeforeSharing' : 'saveToShare')}</p>
        )}
        {!panel && message && (
          <p role="status" className="mt-3">
            {message}
          </p>
        )}
        <div className="workspace">
          <article className="card">
            <div className="row">
              <div className="pair" aria-live="polite">
                <h2>{t('piece.title', { id: index + 1 })}</h2>
                <span className="tag">{range(score.pitches)}</span>
              </div>
              <p>{editing ? t('live') : `${index + 1} ${t('of')} ${pieces.length}`}</p>
            </div>
            {!editing && (
              <div className="variation-choice">
                {variants.length > 1 ? (
                  <>
                    <label htmlFor="variation">{t('sing')}</label>
                    <select
                      id="variation"
                      value={variants.indexOf(activeVariation) - 1}
                      onChange={(e) => updatePrefs({ variant: variants[Number(e.target.value) + 1].id })}
                    >
                      {variants.map((v, i) => (
                        <option key={v.id} value={i - 1}>
                          {label(v, t)}
                          {v.id === exercise.defaultVariationId
                            ? ' · ' + c('Default', 'За замовчуванням')
                            : ''}
                        </option>
                      ))}
                    </select>
                  </>
                ) : (
                  (activeVariation.name !== 'Original lyrics' || activeVariation.description) && (
                    <strong>{label(activeVariation, t)}</strong>
                  )
                )}
                <VariationVideo video={activeVariation.youtube} stop={player.stop} />
                {activeVariation.description && (
                  <Guidance key={activeVariation.id} text={activeVariation.description} />
                )}
              </div>
            )}
            {playable ? (
              <Score
                notes={score.notes}
                lyrics={score.lyrics}
                beat={player.repeating ? -1 : player.beat}
                repeatBeat={player.repeating && player.micStatus === 'ready' ? player.beat : -1}
                sung={player.sung}
              />
            ) : (
              <p className="empty" role="status">
                {score.invalid >= 0
                  ? t('error.notes.invalidAt', { pos: score.invalid + 1, note: score.token })
                  : t('error.notes.empty')}
              </p>
            )}
            {player.micStatus === 'requesting' && <p role="status">{t('micRequest')}</p>}
            {player.micStatus === 'unavailable' && <p role="status">{t('micUnavailable')}</p>}
            {player.status === 'error' && <p role="alert">{t('audioFailed')}</p>}
            {editing ? (
              <div className="editor">
                <div className="row">
                  <label htmlFor="notes">{t('notes')}</label>
                  <button className="link" onClick={() => open('help')}>
                    {t('notation')}
                  </button>
                </div>
                <input
                  id="notes"
                  ref={notesField}
                  autoCapitalize="off"
                  spellCheck={false}
                  placeholder="c d e f | g f e d | c"
                  value={piece.noteInput}
                  onChange={(e) => input({ noteInput: e.target.value })}
                />
                <label htmlFor="lyrics">{t('lyrics')}</label>
                <input
                  id="lyrics"
                  placeholder="Do Re Mi Fa | Sol Fa Mi Re | Do"
                  value={piece.lyricsInput}
                  onChange={(e) => input({ lyricsInput: e.target.value })}
                />
                <div className="row wrap">
                  {play}
                  <div className="pair">
                    <button
                      className="btn"
                      disabled={!playable}
                      onClick={() => {
                        setStep(0)
                        setCopies(1)
                        open('copy')
                      }}
                    >
                      {t('copyPiece')}
                    </button>
                    <button
                      className="icon danger"
                      aria-label={t('piece.delete')}
                      onClick={() => {
                        const rest = pieces.filter((_, i) => i !== index)
                        changePieces(
                          rest.length ? rest : [blankPiece()],
                          Math.max(0, Math.min(index, rest.length - 1))
                        )
                        setUndo({ pieces, index })
                      }}
                    >
                      <TrashIcon />
                    </button>
                  </div>
                </div>
                {undo && (
                  <button className="link" onClick={() => changePieces(undo.pieces, undo.index)}>
                    {t('undo')}
                  </button>
                )}
              </div>
            ) : (
              <>
                <div className="track">
                  <div
                    style={{ width: ((player.beat + 1) / Math.max(1, score.pitches.length)) * 100 + '%' }}
                  />
                </div>
                <div className="row times">
                  <span>{time(Math.max(0, player.beat) * beatDuration(speed))}</span>
                  <strong className="repeat-cue" role="status">
                    {player.repeating && t('yourTurn')}
                  </strong>
                  {time(score.pitches.length * beatDuration(speed))}
                </div>
                <div className="transport">
                  <button
                    className="icon"
                    aria-label={t('prev')}
                    disabled={!index}
                    onClick={() => select(index - 1)}
                  >
                    <BackwardIcon />
                  </button>
                  {play}
                  <button
                    className="icon"
                    aria-label={t('next')}
                    disabled={index === pieces.length - 1}
                    onClick={() => select(index + 1)}
                  >
                    <ForwardIcon />
                  </button>
                  <button
                    className="icon settings-toggle"
                    aria-label={t('playbackSettings')}
                    title={t('playbackSettings')}
                    aria-expanded={settingsOpen}
                    aria-controls="playback-settings"
                    onClick={() => setSettingsOpen((open) => !open)}
                  >
                    <Cog6ToothIcon />
                  </button>
                </div>
                <div id="playback-settings" className="settings" hidden={!settingsOpen}>
                  <label>
                    {t('speed')}
                    <select value={speed} onChange={(e) => updatePrefs({ speed: Number(e.target.value) })}>
                      {speeds.map((v) => (
                        <option key={v} value={v}>
                          {v}×
                        </option>
                      ))}
                    </select>
                  </label>
                  <div>
                    {t('transpose')}
                    <div className="stepper">
                      <button
                        aria-label={t('down')}
                        disabled={shift <= -12}
                        onClick={() => updatePrefs({ shift: shift - 1 })}
                      >
                        <MinusIcon />
                      </button>
                      <button
                        aria-label={t('playback.transpose.reset')}
                        title={t('playback.transpose.reset')}
                        onClick={() => updatePrefs({ shift: 0 })}
                      >
                        {shift > 0 ? '+' : ''}
                        {shift}
                      </button>
                      <button
                        aria-label={t('up')}
                        disabled={shift >= 12}
                        onClick={() => updatePrefs({ shift: shift + 1 })}
                      >
                        <PlusIcon />
                      </button>
                    </div>
                  </div>
                  {piano}
                  <div className="practice-options">
                    {auto && (
                      <>
                        <button
                          className="pair toggle"
                          role="switch"
                          aria-checked={pauseToRepeat}
                          aria-describedby="repeat-hint"
                          onClick={() => updatePrefs({ pauseToRepeat: !pauseToRepeat, pitchDetection: true })}
                        >
                          {t('pauseToRepeat')}
                          <span />
                        </button>
                        <button
                          className="pair toggle"
                          role="switch"
                          disabled={!pauseToRepeat}
                          aria-checked={pauseToRepeat && pitchDetection}
                          aria-describedby="repeat-hint"
                          onClick={() => updatePrefs({ pitchDetection: !pitchDetection })}
                        >
                          {t('pitchDetection')}
                          <span />
                        </button>
                      </>
                    )}
                    <button className="btn mic-test" onClick={() => open('mic')} disabled={player.playing}>
                      <MicrophoneIcon aria-hidden="true" />
                      {t('micTest')}
                    </button>
                    {auto && (
                      <p id="repeat-hint">
                        {t('repeatHint')} <strong>{t('pitchWarning')}</strong> {t('pitchOffHint')}
                      </p>
                    )}
                  </div>
                </div>
                <PitchHistory
                  attempts={pitchHistory.attempts}
                  clear={pitchHistory.clear}
                  repeating={player.repeating}
                />
              </>
            )}
          </article>
          <aside className="card">
            <div className="row wrap">
              <h2>{t('pieces')}</h2>
              {editing ? (
                <button
                  className="link"
                  onClick={() => {
                    changePieces([...pieces, blankPiece(nextId)], pieces.length)
                    notesField.current?.focus()
                  }}
                >
                  ＋ {t('exercise.variants.add')}
                </button>
              ) : (
                <button
                  className="pair toggle"
                  role="switch"
                  aria-checked={auto}
                  onClick={() => updatePrefs({ auto: !auto })}
                >
                  {t('auto')}
                  <span />
                </button>
              )}
            </div>
            <div className="sequence">
              {scores.map((s, i) => (
                <button
                  key={pieces[i].id}
                  aria-current={index === i}
                  aria-label={t('piece.title', { id: i + 1 }) + ' ' + range(s.pitches)}
                  onClick={() => select(i)}
                >
                  <span>{String(i + 1).padStart(2, '0')}</span>
                  {range(s.pitches)}
                  {index === i && <Wave />}
                </button>
              ))}
            </div>
            {editing ? (
              <button className="link" onClick={() => open('variants')}>
                {t('manage')} ›
              </button>
            ) : (
              <p>
                {t('total', {
                  pieces: pieces.length,
                  notes: scores.reduce((n, s) => n + s.pitches.length, 0),
                })}
              </p>
            )}
          </aside>
        </div>
      </main>
      {panel === 'list' && (
        <Lists
          key={listToken}
          token={listToken}
          scrollTop={context?.scrollTop}
          position={context?.list.token === listToken ? context.index : undefined}
          library={library}
          presets={presets}
          query=""
          select={selectList}
          close={close}
          browse={() => {
            chooseTab('lists')
            open('library')
          }}
        />
      )}
      {panel === 'library' && (
        <Modal
          title={t('app.exercises')}
          close={close}
          panelClass="library-sheet"
          actions={
            !search && tab === 'lists' && library.user ? (
              <div ref={setListHeader} />
            ) : (
              <button
                className="btn primary"
                aria-label={c('New Exercise', 'Додати вправу')}
                onClick={addExercise}
              >
                <PlusIcon />
                {c('New', 'Додати')}
              </button>
            )
          }
        >
          <input
            type="search"
            aria-label={t('search')}
            placeholder={t('search')}
            value={query}
            onChange={(e) => setQuery(e.target.value)}
          />
          {search ? (
            <div className="row">
              <strong>{c('Search results', 'Результати пошуку')}</strong>
              <button className="link" onClick={() => setQuery('')}>
                {t('clear')}
              </button>
            </div>
          ) : (
            <div className="library-tabs">
              {tabs.map((key) => (
                <button key={key} aria-pressed={tab === key} onClick={() => chooseTab(key)}>
                  {key === 'lists' ? c('Lists', 'Списки') : t(key)}
                </button>
              ))}
            </div>
          )}
          <div className="library-results" ref={results}>
            <Lists
              key={library.user?.id}
              library={library}
              presets={presets}
              query={query}
              select={selectList}
              close={close}
              browse={() => chooseTab('lists')}
              header={listHeader}
              visible={tab === 'lists' || !!search}
              onAvailabilityChange={setHasLists}
              moreSearchResults={setListMatches}
            />
            {library.busy && <p>{t('auth.working')}</p>}
            {(library.error || message) && <p role="alert">{message || library.error}</p>}
            {search && !listMatches && groups.every((g) => !g.items.length) && <p>{t('noMatch')}</p>}
            {!search && tab === 'presets' && (
              <PresetLibrary
                presets={presets}
                current={exercise.id}
                choose={(e, variant) => replace(e, false, { ...prefs, variant })}
              />
            )}
            {groups
              .filter((g) => g.items.length)
              .map((g) => (
                <section key={g.key}>
                  {search && <h3>{g.name}</h3>}
                  {g.items.map((e) => (
                    <div key={e.id} className="row entry">
                      <button aria-current={e.id === exercise.id || undefined} onClick={() => replace(e)}>
                        {e.name}
                      </button>
                      {e.source !== 'preset' && (
                        <button
                          className="icon"
                          aria-label={c('Actions for ', 'Дії для ') + e.name}
                          onClick={() => setActions(e)}
                        >
                          •••
                        </button>
                      )}
                    </div>
                  ))}
                </section>
              ))}
            {__EXPORT_IMPORT_ENABLED__ && (
              <>
                <button className="btn" onClick={() => file.current?.click()}>
                  {t('app.import')}
                </button>
                <input
                  hidden
                  ref={file}
                  type="file"
                  accept=".json,application/json"
                  onChange={(e) => {
                    const selected = e.target.files?.[0]
                    if (selected) void importFile(selected)
                    e.target.value = ''
                  }}
                />
              </>
            )}
          </div>
          {actions && (
            <Modal title={actions.name} close={() => setActions(undefined)}>
              <div className="grid gap-2">
                <button
                  className="btn"
                  onClick={() => {
                    setActions(undefined)
                    replace(actions, true)
                  }}
                >
                  {t('piece.edit')}
                </button>
                <button
                  className="btn"
                  onClick={() => {
                    setActions(undefined)
                    replace(
                      {
                        ...actions,
                        id: String(Date.now()),
                        createdAt: Date.now(),
                        shareId: undefined,
                        source: 'memory',
                        name: c('Copy of ', 'Копія ') + actions.name,
                      },
                      true
                    )
                  }}
                >
                  {c('Duplicate', 'Дублювати')}
                </button>
                <button
                  className="btn danger"
                  onClick={() => {
                    setRemove(actions)
                    setActions(undefined)
                    open('delete')
                  }}
                >
                  {t('piece.delete')}
                </button>
              </div>
            </Modal>
          )}
        </Modal>
      )}
      {panel === 'delete' && remove && (
        <Modal title={t('modal.delete.title')} close={() => open('library')} busy={library.busy}>
          <p>
            {remove.name} · {t('modal.delete.confirm')}
          </p>
          {library.error && <p role="alert">{library.error}</p>}
          <button
            className="btn danger"
            disabled={library.busy}
            onClick={async () => {
              if (await library.change(remove, true)) {
                if (remove.id === exercise.id && !dirty) replace(defaultPreset)
                open('library')
              }
            }}
          >
            {t('piece.delete')}
          </button>
        </Modal>
      )}
      {panel === 'replace' && (
        <Modal title={t('replace')} close={close}>
          <div className="pair wrap">
            <button className="btn primary" onClick={() => details('save')}>
              {saveLabel}
            </button>
            <button className="btn danger" onClick={() => pending.current?.()}>
              {t('discard')}
            </button>
            <button className="btn" onClick={close}>
              {t('modal.cancel')}
            </button>
          </div>
        </Modal>
      )}
      {(panel === 'save' || panel === 'details') && (
        <Modal title={panel === 'details' ? t('details') : saveLabel} close={close} busy={library.busy}>
          <form
            onSubmit={(e) => {
              e.preventDefault()
              void save()
            }}
          >
            <label>
              {t('modal.save.name')}
              <input required value={name} onChange={(e) => setName(e.target.value)} />
            </label>
            <label>
              {t('modal.save.description')}
              <textarea rows={4} value={description} onChange={(e) => setDescription(e.target.value)} />
            </label>
            {panel === 'save' && (
              <p>
                {saveToCloud
                  ? t('cloudCopyHint')
                  : library.user
                  ? t('exercise.typeInfo.cloud')
                  : t('localOnly')}
              </p>
            )}
            {library.error && <p role="alert">{library.error}</p>}
            <button className="btn primary" disabled={!name.trim() || library.busy}>
              {panel === 'details' ? t('apply') : saveLabel}
            </button>
          </form>
        </Modal>
      )}
      {panel === 'copy' && (
        <Modal title={t('copyPiece')} close={close}>
          <form
            onSubmit={(e) => {
              e.preventDefault()
              copy()
            }}
          >
            <label>
              {t('modal.transpose.semitones')}
              <input
                type="number"
                min="-12"
                max="12"
                required
                defaultValue="0"
                onChange={(e) => setStep(Number(e.target.value))}
              />
            </label>
            <label>
              {t('modal.transpose.copies')}
              <input
                type="number"
                min="1"
                max="99"
                required
                defaultValue="1"
                onChange={(e) => setCopies(Number(e.target.value))}
              />
            </label>
            {message && <p role="alert">{message}</p>}
            <button className="btn primary">{t('piece.copy')}</button>
          </form>
        </Modal>
      )}
      {panel === 'variants' && (
        <Variations
          exercise={exercise}
          piece={piece}
          close={close}
          change={(next) => {
            setExercise(next)
            updatePrefs({ variant: selected(next, variant).id })
          }}
        />
      )}
      {panel === 'share' && shareable && (
        <Modal title={t('share')} close={close}>
          <p>{t(cloudId ? 'cloudLink' : 'included')}</p>
          <input
            readOnly
            aria-label={t('copyLink')}
            value={practiceUrl.href}
            onFocus={(e) => e.target.select()}
          />
          <button
            className="btn primary"
            onClick={async () => {
              try {
                await navigator.clipboard.writeText(practiceUrl.href)
                setCopied(true)
              } catch {
                setMessage(t('manual'))
              }
            }}
          >
            {copied ? t('copied') : t('copyLink')}
          </button>
          {message && <p role="status">{message}</p>}
          {__EXPORT_IMPORT_ENABLED__ && (
            <>
              <p>{t('fileHint')}</p>
              <button className="btn" onClick={() => download(exercise)}>
                {t('download')}
              </button>
            </>
          )}
        </Modal>
      )}
      {panel === 'mic' && <MicTest close={close} />}
      {panel === 'help' && (
        <Modal title={t('help.title')} close={close}>
          {[
            'notesFormat.body',
            'notesFormat.noteNames',
            'notesFormat.accidentals',
            'notesFormat.octaves',
            'notesFormat.bar',
            'lyricsFormat.body',
            'lyricsFormat.bar',
            'lyricsFormat.example',
          ].map((k) => (
            <p key={k}>{t('help.' + k)}</p>
          ))}
        </Modal>
      )}
    </div>
  )
}
