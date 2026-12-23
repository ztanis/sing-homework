# Sing Homework

Sing Homework helps voice teachers give students exercises they can hear, read, and sing along with between lessons. It combines sheet music, syllables, practice instructions, and piano playback in a web browser.

A student may remember the warm-up from a lesson but forget the starting pitch, which syllables to sing, or how the pattern changes key. With Sing Homework, the teacher can send the exercise home and the student can replay it at a comfortable speed and pitch without needing a piano.

## Who it's for

- **Voice teachers** can write a pattern once, build a sequence in different keys, and share it with students.
- **Singing students** can follow the notes and lyrics, slow down a difficult phrase, and practice one piece at a time.
- **Independent singers** can start with a built-in scale, arpeggio, or lip roll and adapt it to their range.

## Try a warm-up

Open **Exercises → Presets** for a six-step **Daily warm-up**. Start with a gentle hum and a lip roll siren, then try repeated notes, the five-note scale, a major triad and descending steps. Each row opens with the sound shown beneath its title. **More exercises** contains the longer scales, intervals and arpeggios.

When a demonstration is available, the **YouTube** link beside **Sing with** opens it in a new tab. To try the five-note lip roll, follow these steps.

1. Choose **Five-note scale** (1-2-3-4-5-4-3-2-1).
2. In **Practice**, choose **Sing with → Lip roll** above the score. Open **Playback settings** beside **Next** for speed and transposition.
3. Press **Play** on **Piece 1**. Listen once, then sing along. Try **0.75×** if you need more time between notes.
4. Use **Transpose** to move the exercise up or down in semitones. To hear a lower piano reference while keeping the written notes unchanged, choose **Piano → Octave lower**. Select the gear again to hide the settings without interrupting playback.
5. Turn on **Auto play** to continue through the remaining pieces hands-free.
6. To sing each piece on your own, turn on **Auto play** to reveal **Pause to repeat** in **Playback settings**, then enable it. After one second, **Your turn** appears for the full length of the piece. The next piece starts one second after the cue disappears.

### See the notes you sing

With **Auto play** and **Pause to repeat** on, start on a piece that has another playable piece after it. Press **Play** and allow microphone access when prompted. Pitch feedback starts automatically during **Your turn**. Pitch detection is experimental and may be inaccurate. A teal ring marks a match. A hollow note shows a different pitch, and the label gives both note names. If space is tight, a small staff appears below the score.

**Singing history** appears below the playback controls and settings as you sing. Read each black target note followed by what you sang. Green ✓ means a match. Red ↑ or ↓ means you sang higher or lower. Once you match a beat, history keeps only that match. Review earlier attempts after playback or select **Clear history** to start fresh.

The octave counts. For example, C3 is one octave below C4. With **Octave lower**, sing C3 for a written C4. Live feedback and history show that match as C4. If the app misses notes, try holding a steady vowel close to the microphone and singing along with the moving pointer.

Pitchy analyzes a single voice in your browser. Detected notes stay in memory until you clear history or reload the page. Audio is never recorded or uploaded, and history stays out of saved exercises and shared links. Declining microphone access keeps playback and the full singing interval available. To retry, allow microphone access in your browser’s site settings and press Play again. Use HTTPS or localhost for microphone access.

## Create an exercise

An exercise contains one or more **pieces**. Each piece has a melody and optional lyrics. Choose **Exercises → New Exercise** to open **Edit** and enter these two lines in the corresponding fields.

**Notes**

```text
c d e f | g f e d | c
```

**Lyrics**

```text
Do Re Mi Fa | Sol Fa Mi Re | Do
```

The score updates as you type. Each note gets one beat in 4/4 time. Separate notes with spaces and use `|` for a bar line. Match each note with one word or syllable.

Use lowercase note names from `a` to `g`. You can add a sharp (`f#4`), a flat (`eb4`), or an octave number from 2 to 7. The default octave is 4, so `c` and `c4` sound the same.

- Use **Copy piece** with a step of **+1** semitone and **3** copies to repeat the pattern in three successively higher keys.
- Use **＋ Add** under **Pieces** to write a different phrase. Use **Variations** to configure techniques, instructions, syllables and the default choice.
- Choose **Save** to give the exercise a name and add practice instructions in the description. Saving a preset creates your own copy.

## Save and share homework

| Goal | How it works |
| --- | --- |
| Assign a list | Sign in, choose **Exercises → New list**, select and order exercises, then choose **Save list → Copy list link**. Students who open it see it in **Shared lists** on this browser. |
| Share a built-in exercise | Choose a preset, adjust the playback settings, and choose **Share → Copy practice link**. The link opens the preset with those settings and the selected lyrics variant. |
| Share a custom or edited exercise | For a local exercise, sign in and choose **Save to cloud** in Practice. Confirm the save, then choose **Share → Copy practice link**. Anyone with the link can practice the latest saved version without signing in. Deleting the cloud exercise invalidates the link. |
| Keep an exercise local | Save while signed out. Sharing is disabled for this browser-only copy. Clearing site data deletes it. |
| Use your library on another device | When cloud storage is configured, sign in with email and password and save to **Cloud**. Sign in with the same account on the other device. Cloud saves do not automatically appear in a student's library. |

## Requirements for practice

- A modern browser with JavaScript, local storage, and Web Audio support. The interface is available in English and Ukrainian.
- Speakers or headphones for piano playback. The browser needs internet access to load the piano samples from `tonejs.github.io`.
- A wider screen is easier to use for editing. On a phone, the piece list appears below the player. Long scores wrap and scroll within the player.

You can practice, edit, import, and export without an account or a microphone. The app plays a reference melody and does not record or grade your singing.

## Run locally

Use **Node.js 22 or later** and **npm**. The project uses React, TypeScript, Vite, Tailwind CSS, VexFlow for sheet music, and Tone.js for piano playback.

```bash
npm ci
npm run dev
```

Open [http://localhost:5173](http://localhost:5173). Without Supabase, the app saves exercises in this browser.

### Optional JSON tools

JSON import and export are hidden by default. To enable **Exercises → Import** and **Share → Download exercise (.json)** for local development, set `export_import_enabled=true` in `.env.local` and restart the dev server. For a single run, use `export_import_enabled=true npm run dev`. Production builds always hide both controls. Practice links work independently of this setting.

### Optional cloud storage

1. Create a Supabase project with email and password authentication enabled. Run [supabase/schema.sql](supabase/schema.sql) in the SQL Editor to create the exercises table and per-user access policies. For existing installations missing `share_id`, apply the [exercise sharing migration](supabase/migrations/20261222172725_exercise_sharing.sql) before deploying cloud sharing. For existing databases apply the [exercise lists migration](supabase/migrations/20261222175830_exercise_lists.sql) before using teacher lists.
2. For local development, set the authentication Site URL to `http://localhost:5173` and add it to the allowed redirect URLs.
3. Copy [.env.example](.env.example) to `.env.local` and fill in the project's URL and public client key.

```env
VITE_SUPABASE_URL=https://YOUR_PROJECT_REF.supabase.co
VITE_SUPABASE_ANON_KEY=your_anon_or_publishable_key
```

Restart Vite after changing these values. For deployment, configure the deployed origin for authentication and supply the variables when building the app. Vite embeds them in the browser bundle, so use only a publishable or legacy anon key.

### Build and test

| Command | Purpose |
| --- | --- |
| `npm run build` | Type-check and build the production site in `dist/`. |
| `npm run preview` | Serve the production build locally. |
| `npx playwright install chromium` | Install Chromium before the first browser test. |
| `npm run test:e2e` | Start a separate Vite server on port 5174 and run the Playwright tests. |

### Docker

```bash
docker build -t sing-homework .
docker run --rm -p 5173:5173 sing-homework
```

The [Dockerfile](Dockerfile) serves the built site with nginx. Its build stage still uses Node 18, below the version required by the installed Supabase client. The Docker build excludes `.env.local` and does not declare Supabase build arguments. Use the local build above for a cloud-enabled site.
