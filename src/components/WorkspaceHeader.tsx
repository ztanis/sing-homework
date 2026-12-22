import { Guidance } from './Variations'
import { useState, type ReactNode } from 'react'
import {
  ArrowUpTrayIcon,
  Bars3Icon,
  ChevronDownIcon,
  CloudArrowUpIcon,
  PencilSquareIcon,
} from '@heroicons/react/24/outline'
import { AuthPanel } from './AuthPanel'
import { useI18n } from '../i18n'

export function Wave() {
  return (
    <svg
      width="22"
      height="22"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.8"
      strokeLinecap="round"
      aria-hidden="true"
    >
      <path d="M2 10v4M6 6v12M10 2v20M14 7v10M18 5v14M22 10v4" />
    </svg>
  )
}

type HeaderProps = {
  editing: boolean
  changeMode: (edit: boolean) => void
  library: () => void
  save: () => void
  saveLabel: string
  saveToCloud: boolean
  share?: () => void
  piano: ReactNode
}

export function WorkspaceHeader({
  editing,
  changeMode,
  library,
  save,
  saveLabel,
  saveToCloud,
  share,
  piano,
}: HeaderProps) {
  const { locale, setLocale, t } = useI18n()
  const [menu, setMenu] = useState(false)
  return (
    <header className="top">
      <div className="brand">
        <span>
          <Wave />
        </span>
        {t('app.title')}
      </div>
      <button
        className="icon hamburger"
        aria-expanded={menu}
        aria-label={t('app.menu')}
        onClick={() => setMenu(!menu)}
      >
        <Bars3Icon />
      </button>
      <div className="account" data-open={menu}>
        <select
          aria-label={t('app.language')}
          value={locale}
          onChange={(e) => setLocale(e.target.value === 'uk' ? 'uk' : 'en')}
        >
          <option value="en">EN</option>
          <option value="uk">UA</option>
        </select>
        <AuthPanel />
        {editing && <div className="mobile-piano">{piano}</div>}
      </div>
      <nav>
        <button
          className="plain"
          onClick={() => {
            setMenu(false)
            library()
          }}
        >
          {t('app.exercises')}
          <ChevronDownIcon />
        </button>
        <div className="modes">
          <button aria-pressed={!editing} onClick={() => changeMode(false)}>
            {t('practice')}
          </button>
          <button aria-pressed={editing} onClick={() => changeMode(true)}>
            {t('piece.edit')}
          </button>
        </div>
      </nav>
      {editing || saveToCloud ? (
        <button
          className="btn primary action"
          onClick={save}
          aria-label={saveToCloud ? saveLabel : undefined}
        >
          <span>{saveLabel}</span>
          <b>{saveToCloud ? <CloudArrowUpIcon /> : t('modal.save.save')}</b>
        </button>
      ) : (
        <button className="btn action" disabled={!share} onClick={share} aria-label={t('share')}>
          <ArrowUpTrayIcon />
          <span>{t('share')}</span>
        </button>
      )}
    </header>
  )
}

export function Banner({
  title,
  description,
  tag,
  edit,
}: {
  title: string
  description?: string
  tag: string
  edit?: () => void
}) {
  const { t } = useI18n()
  return (
    <section className="banner">
      <svg aria-hidden="true" className="art" viewBox="0 0 410 170">
        <circle cx="260" cy="89" r="67" fill="#ffab82" />
        {Array.from({ length: 20 }, (_, j) => (
          <path
            key={j}
            d={`M0 ${180 + j * 4} Q90 ${-80 + j * 9} 196 ${72 + j * 5} T430 ${5 + j * 5}`}
            fill="none"
            stroke="#674ab9"
            strokeWidth="1.7"
          />
        ))}
      </svg>
      <div>
        <small>{tag}</small>
        <h1>
          {title}
          {edit && (
            <button className="icon" aria-label={t('details')} onClick={edit}>
              <PencilSquareIcon />
            </button>
          )}
        </h1>
        {description && <Guidance key={description} text={description} />}
      </div>
    </section>
  )
}
