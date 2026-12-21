# Practice

[Edit](edit.md) · [Exercise list](exercise-list.md) · [Desktop screenshot](design/implemented/practice.png) · [Phone screenshot](design/implemented/mobile.png) · [Expanded settings](design/implemented/mobile-settings.png)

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

### Playback settings

The gear to the right of **Next** opens and closes an inline panel below the playback buttons. It starts closed when an exercise opens, including from a shared link. Use a click, tap, Enter or Space. Hidden controls are skipped during keyboard navigation.

Opening or closing the panel keeps playback and the current values intact. The panel stays open across piece changes and screen rotation. Piano is available here in both portrait and landscape. Auto play remains beside Pieces.

| Control | Default | Effect |
| --- | --- | --- |
| Sing with | Original lyrics | Appears when variants exist. The selected variant replaces the displayed lyrics across all pieces. |
| Speed | 1× | 0.25× through 2× in 0.25× steps. |
| Transpose | 0 | Move the score, displayed ranges and playback by up to 12 semitones either way. Press the number to reset. |
| Piano | As written | Octave lower changes only the sound. |
| Auto play | Off | Continue from the selected piece through the remaining sequence. |
| Pause to repeat | Off | With Auto play enabled, allow one second before and one second after a silent turn as long as the preceding piece. |

During **Your turn**, the score stays on the piece just played, the note highlight clears and the progress bar runs again without piano. The singing turn lasts exactly the number of pitches multiplied by 0.6 seconds divided by the speed multiplier. For example, nine pitches give 5.4 seconds at 1× and 7.2 seconds at 0.75×. The two one-second delays are fixed at every speed. They bring total silence to 7.4 and 9.2 seconds respectively. The usual half-second gap is omitted. The pause only occurs before another playable piece. Single-piece playback, Edit preview and the end of a sequence have no repeat pause. Stop cancels the silence and all queued playback.

Changing any setting stops playback. Settings leave the written exercise unchanged. Opening another exercise from the list retains speed, transpose, piano, auto play and Pause to repeat, and resets the lyrics choice.

While samples load, the play button is disabled. A loading failure leaves the score visible and offers **Retry** for a playable piece. Retry reloads samples, then the singer presses Play. An empty or invalid piece displays a notation message and disables playback.

## Sharing

**Share** stops playback. For an unchanged preset, **Copy practice link** copies the current URL. The dialog also exposes the URL for manual copying if clipboard access fails.

The URL fragment contains the preset slug and only nondefault settings. For example, `#exercise=1-2-3-4-5-4-3-2-1&variant=1&speed=0.75&transpose=1&autoPlay=1&pauseToRepeat=1&octaveLower=1` opens the five-note scale with Lip roll, slower playback, a one-semitone shift, auto play, repeat pauses and lower piano. Variant indices start at zero. The selected piece and playback position are omitted.

Every exercise offers **Download exercise (.json)**. Edited presets and custom exercises use file sharing only. The file contains the current exercise content, including unsaved edits. See [Import](exercise-list.md#import) for the file format.

## Acceptance checks

1. Open Five-note scale, expand Playback settings, choose Lip roll and 0.75×, then transpose up once. Piece 1 changes from C4–G4 to C♯4–G♯4. Choosing Octave lower leaves that written range intact.
2. Enable Auto play and play Piece 1. When Piece 2 starts, switch to Edit. Playback stops and Piece 2 remains selected with its original notes.
3. Open a copied preset link in a fresh browser. Verify Piece 1 and the shared settings. Change a note in Edit, return to Practice and verify that Share offers only the file.

Implementation references include [workspace](../src/components/MusicNotation.tsx), [player](../src/components/usePlayer.ts), [score](../src/components/Score.tsx) and [browser tests](../e2e/workspace.spec.ts).
