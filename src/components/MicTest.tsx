import { useEffect, useState } from 'react'
import { start } from 'tone'
import { useI18n } from '../i18n'
import { noteLabel } from '../lib/music'
import { createMicrophone, requestInput, type Microphone } from '../lib/singing'
import { Modal } from './Modal'

export function MicTest({ close }: { close: () => void }) {
  const { t } = useI18n()
  const [settings, setSettings] = useState<MediaTrackSettings>()
  const [failed, setFailed] = useState(false)
  const [note, setNote] = useState<string | null>(null)

  useEffect(() => {
    let active = true
    let mic: Microphone | undefined
    let stream: MediaStream | undefined
    function release() {
      if (mic) mic.close()
      else stream?.getTracks().forEach((track) => track.stop())
    }
    function fail() {
      release()
      if (active) setFailed(true)
    }
    async function listen() {
      await start()
      if (!active) return
      stream = await requestInput()
      if (!active) return release()
      mic = createMicrophone(stream, setNote, fail)
      setSettings(stream.getAudioTracks()[0].getSettings())
      mic.monitor()
    }
    function hide() {
      if (document.hidden) close()
    }
    document.addEventListener('visibilitychange', hide)
    window.addEventListener('pagehide', close)
    void listen().catch(fail)
    return () => {
      active = false
      document.removeEventListener('visibilitychange', hide)
      window.removeEventListener('pagehide', close)
      release()
    }
  }, [close])

  return (
    <Modal title={t('micTest')} close={close}>
      {failed ? <p role="alert">{t('micFailed')}</p> : !settings ? <p role="status">{t('micWaiting')}</p> : (
        <>
          <p>{t('micTesting')}</p>
          <output className="block rounded-xl bg-teal-50 py-6 text-center text-3xl font-semibold text-teal-800">
            {note ? noteLabel(note) : t('listening')}
          </output>
          <h3>{t('micSettings')}</h3>
          <dl>
            {(['noiseSuppression', 'echoCancellation', 'autoGainControl'] as const).map((key) => (
              <div className="row" key={key}>
                <dt>{t(key)}</dt>
                <dd>{t(settings[key] === undefined ? 'micUnknown' : settings[key] ? 'micOn' : 'micOff')}</dd>
              </div>
            ))}
          </dl>
        </>
      )}
    </Modal>
  )
}
