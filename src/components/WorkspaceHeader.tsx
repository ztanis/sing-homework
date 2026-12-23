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

import { PageLink } from './PageLink'
import { Wave } from './Wave'

type HeaderProps = {
  home: () => void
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
  home,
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
      <PageLink className="brand" href="?welcome" title={t('app.home')} navigate={home}>
        <span>
          <Wave />
        </span>
        {t('app.title')}
      </PageLink>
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
