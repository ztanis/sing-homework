import { readStorage } from './lib/storage';
import React, { createContext, useContext, useMemo, useState } from 'react';

export type Locale = 'en' | 'uk';

type Vars = Record<string, string | number>;

type I18nContextValue = {
  locale: Locale;
  setLocale: (next: Locale) => void;
  t: (key: string, vars?: Vars) => string;
};

const I18nContext = createContext<I18nContextValue | null>(null);

const STORAGE_KEY = 'locale';

const translations: Record<Locale, Record<string, string>> = {
  en: {
    close: "Close",
    localOnly: "Saved in this browser only",
    practice: "Practice",
    share: "Share",
    details: "Edit title and instructions",
    saveCopy: "Save a copy",
    saveChanges: "Save changes",
    outside: "Copies must stay within octaves 2–7. Reduce the step or copy count.",
    saved: "Exercise saved.",
    saveToCloud: "Save to cloud",
    cloudCopyHint: "Save a copy to your account to share it by link. The local version stays in this browser.",
    saveToShare: "To share, sign in and save a cloud copy.",
    saveBeforeSharing: "Save your changes to the cloud to share them.",
    cloudLink: "Anyone with this link can practice the saved exercise with these playback settings, without signing in.",
    unavailable: "This exercise is unavailable.",
    openingLink: "Opening exercise…",
    badFile: "Choose a JSON exercise with a name and at least one piece containing notes.",
    playbackSettings: "Playback settings",
    piano: "Piano",
    written: "As written",
    lower: "Octave lower",
    preparing: "Preparing piano…",
    retry: "Retry",
    preview: "Preview",
    mine: "My exercises",
    presets: "Presets",
    unsaved: "Unsaved",
    live: "Live preview",
    of: "of",
    audioFailed: "Piano samples failed to load. Check your connection and retry.",
    notes: "Notes",
    notation: "Notation help",
    lyrics: "Lyrics",
    copyPiece: "Copy piece",
    undo: "Undo deletion",
    prev: "Previous piece",
    next: "Next piece",
    sing: "Sing with",
    original: "Original lyrics",
    lipRoll: "Lip roll",
    speed: "Speed",
    transpose: "Transpose",
    down: "Down a semitone",
    up: "Up a semitone",
    pieces: "Pieces",
    auto: "Auto play",
    pauseToRepeat: "Pause to repeat",
    pitchDetection: "Pitch detection",
    repeatHint: "Sing after the piano.",
    pitchWarning: "Pitch detection is experimental and may be inaccurate.",
    pitchOffHint: "Turn it off to practice without a microphone.",
    yourTurn: "Your turn",
    singingHistory: "Singing history",
    clearHistory: "Clear history",
    attempt: "Attempt {number}",
    targetNote: "Written",
    matched: "Match",
    different: "Different pitch",
    micTest: "Test microphone",
    micTesting: "Sing a vowel or trill. Audio stays on this device and is never saved.",
    micWaiting: "Waiting for microphone access…",
    micFailed: "Check microphone access in your browser and device settings, then reopen this test.",
    micSettings: "Browser-reported settings",
    noiseSuppression: "Noise suppression",
    echoCancellation: "Echo cancellation",
    autoGainControl: "Automatic gain",
    micOn: "On",
    micOff: "Off",
    micUnknown: "Unknown",
    micRequest: "Allow microphone access for live notes or decline to continue without them.",
    micUnavailable: "Continuing without live notes. Check your microphone and site permissions, then press Play again.",
    listening: "Listening…",
    noPitch: "No steady pitch detected. Check your microphone and try holding a vowel.",
    youSang: "You sang",
    pitchMatch: "You sang {note} ✓",
    pitchDifference: "You sang {sung} · Written {written}",
    manage: "Variations",
    total: "Pieces · {pieces}　Notes · {notes}",
    search: "Search exercises",
    noMatch: "No matching exercises.",
    clear: "Clear search",
    replace: "Save changes before leaving?",
    discard: "Discard",
    apply: "Apply",
    included: "The link includes the preset, lyrics selection, speed, transpose, auto play, repeat pause and piano octave.",
    copyLink: "Copy practice link",
    manual: "Select the link and copy it manually.",
    copied: "Link copied",
    fileHint: "Send this file to your student. Open Exercises → Import to load it. Playback settings stay separate.",
    download: "Download exercise (.json)",
    'app.home': 'Go to homepage',
    'app.menu': 'Menu',
    'piece.edit': 'Edit',
    'app.title': 'Sing Homework',
    'app.exercises': 'Exercises',
    'app.newExercise': 'New Exercise',
    'app.import': 'Import',
    'app.language': 'Language',

    'exercise.list.title': 'Exercises',
    'exercise.tag.preset': 'Warm-up　/　Preset',
    'exercise.tag.memory': 'In memory',
    'exercise.tag.cloud': 'Cloud',
    'exercise.delete': 'Delete',

    'exercise.typeInfo.aria': 'Exercise type info',
    'exercise.typeInfo.title': 'Preset vs In memory vs Cloud',
    'exercise.typeInfo.preset': 'Preset exercises are predefined and shipped with the app.',
    'exercise.typeInfo.memory':
      'In memory exercises are created/edited by you in the browser. They are not guaranteed to persist and can be lost if browser data is cleared. We recommend using Export to keep a copy.',
    'exercise.typeInfo.cloud':
      'Cloud exercises are saved to your account in Supabase and sync across devices when you sign in.',

    'exercise.export': 'Export',
    'exercise.save': 'Save Exercise',

    'auth.signIn': 'Sign in',
    'auth.signUp': 'Sign up',
    'auth.signOut': 'Sign out',
    'auth.signInTitle': 'Sign in',
    'auth.signUpTitle': 'Create account',
    'auth.email': 'Email',
    'auth.password': 'Password',
    'auth.needAccount': 'Need an account? Sign up',
    'auth.haveAccount': 'Already have an account? Sign in',
    'auth.checkEmail': 'Check your email to confirm your account, then sign in.',
    'auth.loading': 'Auth…',
    'auth.working': 'Working…',
    'auth.error': 'Something went wrong',
    'auth.notConfigured': 'Supabase env not set',
    'auth.saveHint': 'Sign in to save exercises to the cloud. Unsigned saves stay in this browser only.',

    'help.title': 'How to Write Notation',
    'help.notesFormat.title': 'Notes Format:',
    'help.notesFormat.body':
      'Use note name with optional octave (e.g., c d e f or c4 d4 e4 f4)',
    'help.notesFormat.noteNames': 'Note names: a, b, c, d, e, f, g',
    'help.notesFormat.accidentals':
      'Accidentals: use # for sharp (e.g., c#4 or just c#) or b for flat (e.g., cb4 or just cb)',
    'help.notesFormat.octaves': 'Octave numbers: 2 (low) to 7 (high)',
    'help.notesFormat.separate': 'Separate notes with spaces',
    'help.notesFormat.bar': 'Use | to create a bar line',
    'help.notesFormat.examples': 'Examples:',
    'help.notesFormat.example.basic': 'basic notes',
    'help.notesFormat.example.acc': 'with accidentals',
    'help.notesFormat.example.bar': 'with bar line',

    'help.lyricsFormat.title': 'Lyrics Format:',
    'help.lyricsFormat.body': 'One word per note, separated by spaces',
    'help.lyricsFormat.perNote': 'Each word will appear under its corresponding note',
    'help.lyricsFormat.bar': 'Use | to separate lyrics for different measures',
    'help.lyricsFormat.example': 'Example: Do Re Mi Fa | Sol La Ti Do',

    'exercise.description.title': 'Exercise Description',
    'exercise.description.showLess': 'Show less',
    'exercise.description.showMore': 'Show more',

    'exercise.variants.title': 'Lyrics Variants',
    'exercise.variants.hint': 'Variant active — lyrics are temporarily overridden. Click again to deselect.',
    'exercise.variants.noLyrics': '(no lyrics)',
    'exercise.variants.addPlaceholder': 'Lyrics for new variant (e.g. Do Re Mi Fa | Sol)',
    'exercise.variants.add': 'Add',
    'exercise.variants.delete': 'Remove variant',

    'playback.speed': 'Playback Speed:',
    'playback.autoNext': 'Auto play next:',
    'toggle.on': 'On',
    'toggle.off': 'Off',
    'playback.octaveLower': 'Play one octave lower:',
    'playback.transpose': 'Transpose:',
    'playback.transpose.reset': 'Reset',

    'piece.title': 'Piece {id}',
    'piece.play': 'Play',
    'piece.stop': 'Stop',
    'piece.copy': 'Copy',
    'piece.delete': 'Delete',
    'piece.collapse': 'Collapse',
    'piece.expand': 'Expand',

    'piece.notes.label': 'Notes (e.g. c d e f | g a b c5):',
    'piece.lyrics.label': 'Lyrics (e.g. Do Re Mi Fa | Sol La Ti Do):',
    'piece.update': 'Update',
    'piece.add': 'Add Piece',

    'modal.transpose.title': 'Transpose Piece',
    'modal.transpose.semitones': 'Number of semitones to transpose (-12 to +12):',
    'modal.transpose.copies': 'Number of copies to create (1 to 99):',
    'modal.cancel': 'Cancel',
    'modal.copy': 'Copy',

    'modal.save.title': 'Save Exercise',
    'modal.save.name': 'Exercise Name:',
    'modal.save.namePlaceholder': 'Enter exercise name',
    'modal.save.description': 'Exercise Description (optional):',
    'modal.save.descriptionPlaceholder': 'Enter description for this exercise...',
    'modal.save.save': 'Save',

    'modal.delete.title': 'Delete Exercise',
    'modal.delete.confirm': 'Are you sure you want to delete this exercise?',
    'modal.delete.delete': 'Delete',

    'confirm.newExercise':
      'Are you sure you want to create a new exercise? Any unsaved changes will be lost.',

    'error.jsonLoad': 'Failed to load exercise JSON',
    'error.notes.empty': 'Please enter at least one note',
    'error.notes.invalidAt':
      'Invalid note format at position {pos}: "{note}". Expected format: note[octave] (e.g., c4, c#5, cb3) or just note (e.g., c, c#, cb)',
    'error.render': 'Error: {message}',
    'error.render.fallback': 'Failed to render notes',
    'error.audioNotReady': 'Audio is not ready yet. Please wait a moment and try again.',
  },
  uk: {
    close: "Закрити",
    localOnly: "Лише в цьому браузері",
    practice: "Практика",
    share: "Поділитися",
    details: "Змінити назву й інструкції",
    saveCopy: "Зберегти копію",
    saveChanges: "Зберегти зміни",
    outside: "Копії мають бути в межах октав 2–7. Зменште крок або кількість копій.",
    saved: "Вправу збережено.",
    saveToCloud: "Зберегти в хмарі",
    cloudCopyHint: "Збережіть копію в обліковому записі, щоб поділитися посиланням. Локальна версія залишиться в цьому браузері.",
    saveToShare: "Щоб поділитися, увійдіть і збережіть копію в хмарі.",
    saveBeforeSharing: "Щоб поділитися змінами, збережіть їх у хмарі.",
    cloudLink: "Кожен, хто має посилання, може виконувати збережену вправу з цими налаштуваннями без входу в обліковий запис.",
    unavailable: "Вправа недоступна.",
    openingLink: "Відкриваємо вправу…",
    badFile: "Виберіть файл JSON з назвою вправи та хоча б одним фрагментом із нотами.",
    playbackSettings: "Налаштування відтворення",
    piano: "Фортепіано",
    written: "Як у нотах",
    lower: "Октавою нижче",
    preparing: "Підготовка…",
    retry: "Повторити",
    preview: "Прослухати",
    mine: "Мої вправи",
    presets: "Стандартні",
    unsaved: "Є зміни",
    live: "Перегляд",
    of: "з",
    audioFailed: "Не вдалося завантажити звуки. Перевірте з’єднання та повторіть спробу.",
    notes: "Ноти",
    notation: "Як записати ноти",
    lyrics: "Текст",
    copyPiece: "Копіювати фрагмент",
    undo: "Скасувати видалення",
    prev: "Попередній фрагмент",
    next: "Наступний фрагмент",
    sing: "Співати з",
    original: "Початковий текст",
    lipRoll: "Трель губами",
    speed: "Швидкість",
    transpose: "Транспозиція",
    down: "На півтон нижче",
    up: "На півтон вище",
    pieces: "Фрагменти",
    auto: "Автогра",
    pauseToRepeat: "Пауза для повторення",
    pitchDetection: "Розпізнавання нот",
    repeatHint: "Співайте після фортепіано.",
    pitchWarning: "Розпізнавання нот може помилятися.",
    pitchOffHint: "Вимкніть його, щоб співати без мікрофона.",
    yourTurn: "Ваша черга",
    singingHistory: "Історія співу",
    clearHistory: "Очистити історію",
    attempt: "Спроба {number}",
    targetNote: "У нотах",
    matched: "Збіг",
    different: "Інша нота",
    micTest: "Перевірити мікрофон",
    micTesting: "Заспівайте голосну або трель. Звук обробляється на пристрої та не зберігається.",
    micWaiting: "Очікування доступу до мікрофона…",
    micFailed: "Перевірте доступ до мікрофона в браузері й на пристрої та відкрийте перевірку ще раз.",
    micSettings: "Параметри за даними браузера",
    noiseSuppression: "Заглушення шуму",
    echoCancellation: "Усунення відлуння",
    autoGainControl: "Автопідсилення",
    micOn: "Увімкнено",
    micOff: "Вимкнено",
    micUnknown: "Невідомо",
    micRequest: "Дозвольте доступ до мікрофона, щоб бачити ноти свого співу, або відмовтеся й продовжуйте без них.",
    micUnavailable: "Показ нот співу недоступний. Перевірте мікрофон і дозволи сайту, потім знову натисніть «Відтворити».",
    listening: "Слухаю…",
    noPitch: "Не вдалося визначити стійку ноту. Перевірте мікрофон і спробуйте протягнути голосний звук.",
    youSang: "Ви заспівали",
    pitchMatch: "Ви заспівали {note} ✓",
    pitchDifference: "Ви заспівали {sung} · У нотах {written}",
    manage: "Варіації",
    total: "Фрагменти · {pieces}　Ноти · {notes}",
    search: "Пошук вправ",
    noMatch: "Вправ не знайдено.",
    clear: "Очистити пошук",
    replace: "Зберегти зміни перед виходом?",
    discard: "Відхилити",
    apply: "Застосувати",
    included: "Посилання містить шаблон, вибір тексту, швидкість, транспозицію, автогру, паузу для повторення й октаву фортепіано.",
    copyLink: "Копіювати посилання",
    manual: "Виділіть посилання й скопіюйте його вручну.",
    copied: "Посилання скопійовано",
    fileHint: "Надішліть файл учню. Щоб відкрити його, виберіть Вправи → Імпорт. Параметри відтворення не входять до файлу.",
    download: "Завантажити вправу (.json)",
    'app.home': 'На головну сторінку',
    'app.menu': 'Меню',
    'piece.edit': 'Редагувати',
    'app.exercises': 'Вправи',
    'app.newExercise': 'Нова вправа',
    'app.import': 'Імпорт',
    'app.language': 'Мова',

    'exercise.list.title': 'Вправи',
    'exercise.tag.preset': 'Стандартні',
    'exercise.tag.memory': 'У памʼяті',
    'exercise.tag.cloud': 'Хмара',
    'exercise.delete': 'Видалити',

    'exercise.typeInfo.aria': 'Інформація про тип вправи',
    'exercise.typeInfo.title': 'Шаблон vs У памʼяті vs Хмара',
    'exercise.typeInfo.preset': 'Шаблонні вправи визначені заздалегідь і постачаються разом із застосунком.',
    'exercise.typeInfo.memory':
      'Вправи «у памʼяті» створюються/редагуються у браузері. Їх не гарантовано зберігати назавжди — дані можуть зникнути, якщо очистити дані браузера. Рекомендуємо використовувати «Експорт», щоб зберегти копію.',
    'exercise.typeInfo.cloud':
      'Хмарні вправи зберігаються у вашому акаунті Supabase і синхронізуються між пристроями після входу.',

    'exercise.export': 'Експорт',
    'exercise.save': 'Зберегти вправу',

    'auth.signIn': 'Увійти',
    'auth.signUp': 'Зареєструватися',
    'auth.signOut': 'Вийти',
    'auth.signInTitle': 'Вхід',
    'auth.signUpTitle': 'Створити акаунт',
    'auth.email': 'Email',
    'auth.password': 'Пароль',
    'auth.needAccount': 'Немає акаунта? Зареєструватися',
    'auth.haveAccount': 'Вже є акаунт? Увійти',
    'auth.checkEmail': 'Перевірте email, щоб підтвердити акаунт, потім увійдіть.',
    'auth.loading': 'Авторизація…',
    'auth.working': 'Зачекайте…',
    'auth.error': 'Щось пішло не так',
    'auth.notConfigured': 'Не налаштовано Supabase env',
    'auth.saveHint': 'Увійдіть, щоб зберігати вправи в хмарі. Без входу вони лишаються лише в цьому браузері.',

    'help.title': 'Як писати нотацію',
    'help.notesFormat.title': 'Формат нот:',
    'help.notesFormat.body': 'Використовуйте назву ноти з необовʼязковою октавою (наприклад, c d e f або c4 d4 e4 f4)',
    'help.notesFormat.noteNames': 'Назви нот: a, b, c, d, e, f, g',
    'help.notesFormat.accidentals':
      'Альтерації: # для дієза (наприклад, c#4 або просто c#) або b для бемоля (наприклад, cb4 або просто cb)',
    'help.notesFormat.octaves': 'Октави: 2 (низька) до 7 (висока)',
    'help.notesFormat.separate': 'Розділяйте ноти пробілами',
    'help.notesFormat.bar': 'Використовуйте | для риски такту',
    'help.notesFormat.examples': 'Приклади:',
    'help.notesFormat.example.basic': 'базові ноти',
    'help.notesFormat.example.acc': 'з альтераціями',
    'help.notesFormat.example.bar': 'з рискою такту',

    'help.lyricsFormat.title': 'Формат тексту:',
    'help.lyricsFormat.body': 'Одне слово на ноту, розділене пробілами',
    'help.lyricsFormat.perNote': 'Кожне слово відображається під відповідною нотою',
    'help.lyricsFormat.bar': 'Використовуйте | для розділення тексту між тактами',
    'help.lyricsFormat.example': 'Приклад: Do Re Mi Fa | Sol La Ti Do',

    'exercise.description.title': 'Опис вправи',
    'exercise.description.showLess': 'Показати менше',
    'exercise.description.showMore': 'Показати більше',

    'exercise.variants.title': 'Варіанти тексту',
    'exercise.variants.hint': 'Варіант активний — текст тимчасово замінено. Натисніть ще раз, щоб скасувати.',
    'exercise.variants.noLyrics': '(без тексту)',
    'exercise.variants.addPlaceholder': 'Текст нового варіанту (напр. До Ре Мі Фа | Соль)',
    'exercise.variants.add': 'Додати',
    'exercise.variants.delete': 'Видалити варіант',

    'playback.speed': 'Швидкість відтворення:',
    'playback.autoNext': 'Автовідтворення наступної:',
    'toggle.on': 'Увімк.',
    'toggle.off': 'Вимк.',
    'playback.octaveLower': 'На октаву нижче:',
    'playback.transpose': 'Транспозиція:',
    'playback.transpose.reset': 'Скинути',

    'piece.title': 'Фрагмент {id}',
    'piece.play': 'Відтворити',
    'piece.stop': 'Зупинити',
    'piece.copy': 'Копіювати',
    'piece.delete': 'Видалити',
    'piece.collapse': 'Згорнути',
    'piece.expand': 'Розгорнути',

    'piece.notes.label': 'Ноти (напр. c d e f | g a b c5):',
    'piece.lyrics.label': 'Текст (напр. Do Re Mi Fa | Sol La Ti Do):',
    'piece.update': 'Оновити',
    'piece.add': 'Додати фрагмент',

    'modal.transpose.title': 'Транспонувати фрагмент',
    'modal.transpose.semitones': 'Кількість півтонів для транспозиції (-12 до +12):',
    'modal.transpose.copies': 'Скільки копій створити (1 до 99):',
    'modal.cancel': 'Скасувати',
    'modal.copy': 'Копіювати',

    'modal.save.title': 'Зберегти вправу',
    'modal.save.name': "Назва вправи:",
    'modal.save.namePlaceholder': 'Введіть назву вправи',
    'modal.save.description': 'Опис вправи (необовʼязково):',
    'modal.save.descriptionPlaceholder': 'Введіть опис цієї вправи...',
    'modal.save.save': 'Зберегти',

    'modal.delete.title': 'Видалити вправу',
    'modal.delete.confirm': 'Ви впевнені, що хочете видалити цю вправу?',
    'modal.delete.delete': 'Видалити',

    'confirm.newExercise': 'Створити нову вправу? Усі незбережені зміни буде втрачено.',

    'error.jsonLoad': 'Не вдалося завантажити JSON вправи',
    'error.notes.empty': 'Будь ласка, введіть хоча б одну ноту',
    'error.notes.invalidAt':
      'Неправильний формат ноти на позиції {pos}: "{note}". Очікується: нота[октава] (напр., c4, c#5, cb3) або лише нота (напр., c, c#, cb)',
    'error.render': 'Помилка: {message}',
    'error.render.fallback': 'Не вдалося намалювати ноти',
    'error.audioNotReady': 'Аудіо ще не готове. Зачекайте трохи та спробуйте ще раз.',
  },
};

function interpolate(template: string, vars?: Vars) {
  if (!vars) return template;
  return template.replace(/\{(\w+)\}/g, (_, k) => (k in vars ? String(vars[k]) : `{${k}}`));
}

function normalizeLocale(input: unknown): Locale {
  return input === 'uk' ? 'uk' : 'en';
}

function detectDefaultLocale(): Locale {
  const nav = typeof navigator !== 'undefined' ? navigator.language : '';
  return nav.toLowerCase().startsWith('uk') ? 'uk' : 'en';
}

export function I18nProvider({ children }: { children: React.ReactNode }) {
  const [locale, setLocaleState] = useState<Locale>(() => {
    const saved = readStorage(STORAGE_KEY);
    return saved ? normalizeLocale(saved) : detectDefaultLocale();
  });

  const setLocale = (next: Locale) => {
    setLocaleState(next);
    try {
      localStorage.setItem(STORAGE_KEY, next);
    } catch {
      // ignore
    }
  };

  const t = useMemo(() => {
    return (key: string, vars?: Vars) => {
      const table = translations[locale] ?? translations.en;
      const fallback = translations.en;
      const raw = table[key] ?? fallback[key] ?? key;
      return interpolate(raw, vars);
    };
  }, [locale]);

  const value = useMemo<I18nContextValue>(() => ({ locale, setLocale, t }), [locale, t]);

  return <I18nContext.Provider value={value}>{children}</I18nContext.Provider>;
}

export function useI18n() {
  const ctx = useContext(I18nContext);
  if (!ctx) throw new Error('useI18n must be used within I18nProvider');
  return ctx;
}

