import { useRef, useState } from 'react'
import MusicNotation, { type MusicNotationHandle } from './components/MusicNotation'
import { AuthPanel } from './components/AuthPanel'
import { useI18n } from './i18n'

function App() {
  const musicNotationRef = useRef<MusicNotationHandle | null>(null)
  const [menuShown, setMenuShown] = useState(false)
  const [actionsShown, setActionsShown] = useState(false)
  const { locale, setLocale, t } = useI18n()

  return (
    <div className="min-h-screen bg-gray-100 p-3 sm:p-8">
      <div className="max-w-4xl mx-auto">
        <header className="mb-4 sm:mb-8">
          <div className="flex items-center gap-2 text-sm sm:text-base">
            <h1 className="flex-1 text-base leading-tight sm:text-3xl font-bold">{t('app.title')}</h1>
            <button
              aria-expanded={menuShown}
              onClick={() => musicNotationRef.current?.toggleMenu()}
              className="shrink-0 px-2 sm:px-4 py-2 bg-gray-600 text-white rounded hover:bg-gray-700"
            >
              {menuShown ? t('app.hideExercises') : t('app.exercises')}
            </button>
            <button
              aria-expanded={actionsShown}
              onClick={() => setActionsShown(!actionsShown)}
              className="rounded border bg-white px-2 py-2 hover:bg-gray-50"
            >
              {t('app.menu')}
            </button>
          </div>
          <div hidden={!actionsShown}>
            <div className="mt-3 flex flex-wrap items-center gap-3 rounded-lg bg-white p-3 shadow">
              <AuthPanel />
              <div className="flex items-center gap-2">
                <span className="text-sm text-gray-700">{t('app.language')}</span>
                <select
                  value={locale}
                  onChange={(e) => setLocale(e.target.value === 'uk' ? 'uk' : 'en')}
                  className="px-3 py-2 border rounded bg-white"
                  aria-label={t('app.language')}
                >
                  <option value="en">EN</option>
                  <option value="uk">UA</option>
                </select>
              </div>
              <button
                onClick={() => musicNotationRef.current?.createNewExercise()}
                className="px-4 py-2 bg-green-600 text-white rounded hover:bg-green-700"
              >
                {t('app.newExercise')}
              </button>
              <button
                onClick={() => musicNotationRef.current?.importExercise()}
                className="px-4 py-2 bg-gray-600 text-white rounded hover:bg-gray-700"
              >
                {t('app.import')}
              </button>
            </div>
          </div>
        </header>

        <div className="bg-white rounded-lg shadow-lg p-3 sm:p-6 mb-8">
          <MusicNotation ref={musicNotationRef} onMenuShownChange={setMenuShown} />
        </div>
      </div>
    </div>
  )
}

export default App 