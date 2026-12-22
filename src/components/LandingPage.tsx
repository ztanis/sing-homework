import { PageLink } from './PageLink'
import { ArrowRightIcon, MusicalNoteIcon, AdjustmentsHorizontalIcon, MicrophoneIcon, CheckCircleIcon } from '@heroicons/react/24/outline'
import { PlayIcon, StopIcon } from '@heroicons/react/24/solid'
import { useI18n } from '../i18n'
import { Wave } from './Wave'
import { usePlayer } from './usePlayer'
import './landing.css'

const copy = {
  en: {
    steps: 'How it works', people: 'Who it’s for', open: 'Open app',
    title: 'Sing with', emphasis: 'confidence.',
    intro: 'Practice vocal exercises with piano accompaniment, follow the notes, and sing at your own pace.',
    start: 'Start singing', free: 'No sign-up needed',
    demo: 'Five-note scale', play: 'Play sample', stop: 'Stop sample',
    instructions: [
      ['Pick an exercise', 'Choose a warm-up from the library or open a link from your teacher.'],
      ['Make it yours', 'Change the key to fit your range and slow down tricky phrases.'],
      ['Sing along', 'Press Play and follow the notes and syllables. Turn on Pause to repeat to sing each phrase on your own.'],
    ],
    teachers: 'Voice teachers',
    teaching: 'Create exercises for your students. You only need an account to share your own exercises or create homework lists.',
    add: 'Try adding your own exercise',
    singers: 'Students and independent singers',
    singing: 'Practice what your teacher assigned, warm up with a scale, or add your own exercises. No account needed.',
  },
  uk: {
    steps: 'Як це працює', people: 'Для кого', open: 'Відкрити',
    title: 'Співайте', emphasis: 'впевнено.',
    intro: 'Виконуйте вокальні вправи під фортепіано, стежте за нотами та співайте у власному темпі.',
    start: 'Почати співати', free: 'Без реєстрації',
    demo: 'П’ять нот', play: 'Послухати приклад', stop: 'Зупинити приклад',
    instructions: [
      ['Оберіть вправу', 'Виберіть розспівку в бібліотеці або відкрийте посилання від викладача.'],
      ['Налаштуйте звучання', 'Змініть тональність під свій діапазон і сповільніть складні фрази.'],
      ['Співайте разом', 'Натисніть кнопку відтворення та стежте за нотами й складами. Увімкніть паузу для повторення, щоб заспівати кожну фразу самостійно.'],
    ],
    teachers: 'Викладачам вокалу',
    teaching: 'Створюйте вправи для учнів. Реєстрація потрібна лише для того, щоб ділитися власними вправами або складати списки домашніх завдань.',
    add: 'Спробуйте додати власну вправу',
    singers: 'Учням і тим, хто займається самостійно',
    singing: 'Виконуйте завдання викладача, розспівуйтеся за вправами з бібліотеки або додавайте власні вправи. Усе це доступно без реєстрації.',
  },
}

const scale = ['C4', 'D4', 'E4', 'F4', 'G4', 'F4', 'E4', 'D4', 'C4']

function Sample() {
  const { locale, t } = useI18n()
  const words = copy[locale]
  const player = usePlayer()
  const failed = player.status === 'error'
  const label = failed ? t('retry') : player.playing ? words.stop : words.play
  return (
    <div className="sample">
      <button aria-label={label} disabled={player.status === 'loading'} onClick={() => {
        if (failed) player.retry()
        else if (player.playing) player.stop()
        else void player.play([scale], { speed: 1, lower: false, pauseToRepeat: false, pitchDetection: false },
          () => {}, () => () => {})
      }}>
        {player.playing ? <StopIcon /> : <PlayIcon />}
      </button>
      <div>
        <strong>{failed ? t('retry') : words.demo}</strong>
        {failed ? <p>{t('audioFailed')}</p> : (
          <div className="sample-wave" aria-hidden="true">
            {scale.map((_, i) => <span key={i} data-active={i <= player.beat}>
              {[8, 18, 12, 24, 15, 7].map(h => <i key={h} style={{height: h * (1 - Math.abs(4-i)*.12)}} />)}
            </span>)}
          </div>
        )}
      </div>
      {!failed && <small>0:05</small>}
    </div>
  )
}

export default function LandingPage({ resume, addExercise }: { resume?: () => void; addExercise?: () => void }) {
  const { locale, setLocale, t } = useI18n()
  const words = copy[locale]
  const start = <PageLink className="start-singing" href="?practice" navigate={resume}>{words.start}<ArrowRightIcon /></PageLink>
  return (
    <div className="landing" lang={locale}>
      <header>
        <div className="brand"><span><Wave /></span>Sing Homework</div>
        <nav>
          <a href="#steps">{words.steps}</a>
          <a href="#people">{words.people}</a>
        </nav>
        <select aria-label={t('app.language')} value={locale}
          onChange={e => setLocale(e.target.value === 'uk' ? 'uk' : 'en')}>
          <option value="en">EN</option>
          <option value="uk">UA</option>
        </select>
        <PageLink className="open-app" href="?practice" navigate={resume}>{words.open}<ArrowRightIcon /></PageLink>
      </header>
      <main>
        <section className="intro">
          <div>
            <h1>{words.title} <em>{words.emphasis}
              <svg viewBox="0 0 400 20" aria-hidden="true"><path fill="#ffb632" d="M1 16Q116 -12 399 10Q404 14 391 15Q160 3 6 20Z"/></svg>
            </em></h1>
            <p>{words.intro}</p>
            {start}
            <div className="no-signup"><CheckCircleIcon />{words.free}</div>
          </div>
          <div className="singer">
            <img src="/singer.svg" width="560" height="460" alt="" />
            <Sample />
          </div>
        </section>
        <section id="steps">
          <h2>{words.steps}</h2>
          <ol>
            {words.instructions.map(([title, text], i) => {
              const Icon = [MusicalNoteIcon, AdjustmentsHorizontalIcon, MicrophoneIcon][i]
              return <li key={title}>
                <span><Icon /><b>{i + 1}</b></span>
                <h3>{title}</h3><p>{text}</p>
              </li>
            })}
          </ol>
        </section>
        <section id="people">
          <h2>{words.people}</h2>
          <ul>
            <li>
              <h3>{words.teachers}</h3>
              <p>{words.teaching}</p>
              <PageLink className="open-app" href="?practice&new" navigate={addExercise}>
                {words.add}<ArrowRightIcon />
              </PageLink>
            </li>
            <li>
              <h3>{words.singers}</h3>
              <p>{words.singing}</p>
              {start}
            </li>
          </ul>
        </section>
      </main>
    </div>
  )
}
