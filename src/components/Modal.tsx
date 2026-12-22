import { Dialog } from '@headlessui/react'
import { XMarkIcon } from '@heroicons/react/24/outline'
import type { ReactNode } from 'react'
import { useI18n } from '../i18n'

export function Modal({
  title,
  close,
  children,
  busy,
  actions,
  panelClass,
}: {
  title: string
  close: () => void
  children: ReactNode
  busy?: boolean
  actions?: ReactNode
  panelClass?: string
}) {
  const { t } = useI18n()
  return (
    <Dialog open onClose={() => !busy && close()} className="relative z-50">
      <div className="fixed inset-0 bg-slate-950/40" aria-hidden="true" />
      <div className="fixed inset-0 flex items-center justify-center p-3">
        <Dialog.Panel className={`sheet ${panelClass ?? ''}`}>
          <div className="row">
            <Dialog.Title as="h2">{title}</Dialog.Title>
            {actions}
            <button className="icon" aria-label={t('close')} onClick={close} disabled={busy}>
              <XMarkIcon />
            </button>
          </div>
          {children}
        </Dialog.Panel>
      </div>
    </Dialog>
  )
}
