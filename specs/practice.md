# Practice

[Edit](edit.md) · [Exercise list](exercise-list.md) · [Desktop screenshot](design/implemented/practice.png) · [Phone screenshot](design/implemented/mobile.png) · [Expanded settings](design/implemented/mobile-settings.png) · [Exercise structure](change-request-exercise-structure.md)

Practice lets a singer read one piece, hear its melody and work through an exercise in order. An **exercise** contains one or more **pieces**. Each piece has its own notes and optional lyrics.

## Opening an exercise

On startup, a recognized preset link takes priority over the last exercise stored in this browser. Without either, the app opens the first preset. The initial selection is Piece 1. If its Notes field is blank, startup opens Edit.

Choosing an exercise from **Exercises** opens Piece 1 in Practice. Switching between Practice and Edit stops playback and keeps the selected piece and draft. Changes made in Edit are available immediately in Practice.

## Score and navigation

- The banner shows the exercise name, source, optional instructions and unsaved status. The player shows the selected piece number, pitch range and position in the sequence.
- The score displays quarter notes in 4/4 with lyrics under their corresponding notes. Measures wrap onto additional lines. A long score scrolls within the player.
- **Pieces** lists each range in order, marks the current piece and shows exercise totals. At 900 CSS pixels or narrower, the list moves below the player. Selecting a piece there brings the player back into view.
- **Previous**, **Next** and selecting a row stop playback and select a piece without starting it. Previous is disabled on the first piece and Next on the last.

## Playback

**Play** starts at the beginning of the selected piece. The score highlights the sounding note and follows it into view. The progress bar and time labels refer to the current piece. **Stop** clears progress and the highlight. The next Play starts that piece from the beginning.

At 1×, each pitch sounds for 0.5 seconds followed by a 0.1-second gap. Speed scales both intervals. Bar lines take no time. By default, Auto play adds 0.5 seconds between pieces and ends after the last piece or before the first unplayable piece. It never loops.

### Singing variations

Choose **Sing with** above the score to switch techniques. Guidance, syllables and any YouTube link update together. Playback stops and the current piece stays selected. The **Daily warm-up** rows select the suggested sound. Practice links can specify a variation. Other entries use the saved default.

When a matching video is available, the **YouTube** link stops playback and opens a new tab. It starts at the relevant chapter when available or names the exercise number in a longer lesson.

From a teacher list, use **Back to** to return to the list. **Next exercise** appears on the final piece when another available exercise follows. Auto play stays within the exercise.

### Playback settings

The gear to the right of **Next** opens and closes an inline panel below the playback buttons. It starts closed when an exercise opens, including from a shared link. Use a click, tap, Enter or Space. Hidden controls are skipped during keyboard navigation.

Opening or closing the panel keeps playback and the current values intact. The panel stays open across piece changes and screen rotation. Piano is available here in both portrait and landscape. Auto play remains beside Pieces.

| Control | Default | Effect |
| --- | --- | --- |
| Speed | 1× | 0.25× through 2× in 0.25× steps. |
| Transpose | 0 | Move the score, displayed ranges and playback by up to 12 semitones either way. Press the number to reset. |
| Piano | As written | Octave lower plays the piano one octave below the written score. |
| Auto play | Off | Continue from the selected piece through the remaining sequence. |
| Pause to repeat | Off | Visible only while Auto play is enabled. Allow one second before and one second after a silent turn as long as the preceding piece. |
| Pitch detection | On when Pause to repeat is enabled | Switch it off to repeat without microphone access, live notes or new history. Turning Pause to repeat off and on resets detection to on. |

During **Your turn**, the score stays on the piece just played, the note highlight clears and the progress bar runs again without piano. The singing turn lasts exactly the number of pitches multiplied by 0.6 seconds divided by the speed multiplier. For example, nine pitches give 5.4 seconds at 1× and 7.2 seconds at 0.75×. The two one-second delays are fixed at every speed. They bring total silence to 7.4 and 9.2 seconds respectively. The usual half-second gap is omitted. With Auto play and Pause to repeat enabled, every playable piece gets a singing turn, including the final piece and single-piece exercises. Edit preview skips singing turns. Stop cancels the silence and all queued playback.

Changing any setting stops playback. Settings leave the written exercise unchanged. Opening another exercise from the list retains speed, transpose, piano, auto play, Pause to repeat and pitch detection, and selects the saved default variation.

While samples load, the play button is disabled. A loading failure leaves the score visible and offers **Retry** for a playable piece. Retry reloads samples, then the singer presses Play. An empty or invalid piece displays a notation message and disables playback.

### Microphone test

While playback is stopped, choose **Playback settings → Test microphone**. Sing a sustained vowel, then try a lip roll or rolled R on the same pitch. The monitor shows the actual sung octave without transposition or scoring. It reports the browser’s noise suppression, echo cancellation and automatic gain settings. **Unknown** means the browser omitted that setting. Device processing may still apply. Closing the dialog or hiding the page releases the microphone.

### Automatic pitch feedback

[Matching note](design/implemented/pitch-match.png) · [Different note](design/implemented/pitch-different.png) · [Compact staff](design/implemented/pitch-compact.png) · [Wrapped mobile score](design/implemented/pitch-wrapped.png)

When pitch detection is enabled and a sequence includes a repeat turn, Play requests microphone access before starting the audio clock. Opening a link, previewing a piece in Edit or playing without an upcoming repeat skips the request. Permission denial or unavailable input displays a recovery hint and preserves all singing turns. The app does not prompt again between pieces.

- During **Your turn**, a microphone icon indicates listening. A teal pointer identifies the active beat. Silence and uncertain input leave a neutral listening message. Stable pitches appear by note name and octave.
- Brief changes from vibrato or a transition between vowels should not add extra notes. The detector tracks continuously across beats and holds the last confirmed live note through gaps of up to 120 ms. Held readings never count toward history. Each beat needs fresh evidence, with a short allowance for the previous sound to finish.
- A match rings the current notehead in teal. A different pitch appears as a hollow note beside the written note or on a compact staff below the score. The comparison uses the transposed written pitch and treats enharmonic equivalents as equal. With Octave lower, the score and range stay unchanged. Live feedback and history shift sung pitches up one octave before comparison and display.
- The microphone track is disabled during piano and the lead-in. The first steady pitch sets a timing correction once per phrase. An onset within 1.25 beats (up to 800 ms) can shift the live marker and history together. Listening then continues into the final gap by that amount, with the microphone indicator visible. Piano timing stays fixed. The app releases it on Stop, completion or leaving Practice. Hiding the page while microphone access is pending or active stops the session.
- The detector runs locally. Neither audio nor detected notes enter exercise data, saved settings, exports or links.

### Singing history

[Desktop review](design/implemented/history.png) · [Mobile correction](design/implemented/history-mobile.png)

During each microphone-enabled singing turn, a new attempt appears below playback and any expanded settings. Attempts are labeled by exercise, piece and attempt number, newest first. Each staff preserves the transposed written pitches at the time of the attempt.

| Mark | Meaning |
| --- | --- |
| Black note | Written target for this beat |
| Green note and ✓ | Sung pitch matched the target, including octave |
| Red note and ↑ or ↓ | Sung pitch was higher or lower than the target |
| Black note alone | No stable pitch detected yet |

If an entire turn finishes without a stable pitch, a message suggests checking the microphone and holding a vowel. The written notes remain visible.

Once a beat matches, history keeps just that match and ignores other pitches on the same beat. Holding a pitch adds one note per beat. Stopping, replaying, navigating or changing settings preserves earlier attempts. History stays in page memory until Clear history or reload. Clear history is disabled during the singing turn.

See the [pitch feedback tasks](tasks-pitch-feedback.md) and [browser tests](../e2e/pitch.spec.ts).

## Sharing

Sharing depends on the [exercise type](exercise-list.md#exercise-types). **Share** stops playback. **Copy practice link** copies the current URL for an unchanged preset or a link containing a unique ID for a saved cloud exercise. Anyone with a cloud link can practice the exercise without signing in. Only the owning teacher can change or delete the original.

For **In memory** exercises and local drafts, keep **Share** disabled while signed out. Once signed in, replace it with **Save to cloud**. Confirming creates a separate cloud copy and opens it with **Share** available. The local version remains private. For unsaved edits, require a cloud save before sharing the changes.

For shareable exercises, the dialog also exposes the URL for manual copying if clipboard access fails. Only the local development server with `export_import_enabled=true` also offers a JSON download for [Import](exercise-list.md#import). Hide the download and file instructions by default and in all production builds.

The preset URL fragment contains the preset slug and only nondefault settings. For example, `#exercise=1-2-3-4-5-4-3-2-1&variant=1&speed=0.75&transpose=1&autoPlay=1&pauseToRepeat=1&octaveLower=1` opens the five-note scale with Lip roll, slower playback, a one-semitone shift, auto play, repeat pauses and lower piano. Links with `pitchDetection=0` disable detection. Older links with repeat turns default to detection on. Legacy variant indices start at zero. New links use a stable variation ID such as `variation=legacy-1`. The selected piece and playback position are omitted.

See the [sharing change request](change-request-exercise-sharing.md) for cloud access and local sharing checks.

## Acceptance checks

1. Open Five-note scale, choose Lip roll, expand Playback settings and choose 0.75×, then transpose up once. Piece 1 changes from C4–G4 to C♯4–G♯4. Choosing Octave lower leaves that written range intact.
2. Enable Auto play and play Piece 1. When Piece 2 starts, switch to Edit. Playback stops and Piece 2 remains selected with its original notes.
3. Open a copied preset link in a fresh browser. Verify Piece 1 and the shared settings. Change a note in Edit, return to Practice and verify that sharing the edited version requires saving it to the cloud.

Implementation references include [workspace](../src/components/MusicNotation.tsx), [player](../src/components/usePlayer.ts), [score](../src/components/Score.tsx) and [browser tests](../e2e/workspace.spec.ts).
