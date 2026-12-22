# Change request — Show sung notes during Your turn

**Status** Implemented · [Tasks and verification](tasks-pitch-feedback.md) · **Area** [Practice playback](practice.md#playback)

## User goal

When I repeat a piece without the piano, I want to see the note I am singing on the same staff as the exercise. If I sing a different note, I want to see where it falls relative to the written note.

## Interaction

1. Show **Pitch detection** beside **Pause to repeat**. Enable it by default when repeat turns are enabled. Switching it off keeps the singing turns without microphone access or new history.
2. When the singer presses **Play**, request microphone access only if pitch detection is enabled and the sequence includes a singing turn. If permission is denied or no microphone is available, continue with the same playback and silent turns. Explain how to restore access without prompting again between pieces.
3. Use **Pitchy** to analyze live microphone input only while **Your turn** is active. Keep the existing sequence of piano, one second of silence, the full singing turn, one second of silence and the next piece. For a delayed vocal onset, keep **Your turn** active into the final second by the estimated delay, as described in [Practice](practice.md#automatic-pitch-feedback). The next piano phrase stays on schedule. The standalone microphone test runs only on explicit request.
4. Show live feedback on the current score and add stable pitches to history. Clear only the live marker when the turn ends, the user stops playback, switches pieces or modes, or turns off Auto play or Pause to repeat.

## Singing history

[Desktop review](design/implemented/history.png) · [Mobile correction](design/implemented/history-mobile.png)

A live cue can pass too quickly to review. During **Your turn**, show a separate **Singing history** section below the playback buttons and the optional settings panel. Opening or closing settings must leave history visible.

- Start a new staff for each singing turn with microphone access. Identify the exercise, piece and attempt. New attempts appear first. Keep the written pitches as they appeared during that attempt, including transposition.
- Draw each target note in black. As the singer sings, add a green note next to its target for an exact match, or a red note at the detected pitch for a difference. Show note names and a check or direction arrow for users who cannot distinguish the colors.
- Keep detections in order until a pitch matches. Then keep only that match for the beat. A sustained pitch appears once per beat. Quiet or uncertain input adds nothing and never erases a previous detection.
- Preserve completed and partial attempts through silence, Stop, Auto play, replay, changes to settings and navigation. History is available in Practice for the lifetime of the page. Provide **Clear history** between turns.
- Wrap long staves on phones. Previous notes stay available for review without replaying the exercise.

## How to show the detected note

Prefer the existing staff. Keep the written melody, lyrics and piano playback highlight intact. Use a distinct color for the singer and pair it with a shape or text so color is never the only cue.

| During the current beat | Display |
| --- | --- |
| The detected pitch matches the written note | Highlight that notehead in teal with an outline. Show the detected name and octave, for example **D4**. |
| A different pitch is detected | Keep the target visible. Draw a hollow teal notehead at the detected pitch beside the current beat, with an accidental or ledger lines when needed. Show both names, for example **Sung E4 · Written D4**. |
| The microphone is quiet or the pitch is uncertain | Remove the sung marker and show a neutral listening state. Do not mark the note as incorrect. |
| The existing staff cannot display feedback legibly | Use a separate compact staff labeled **You sang** directly below the score. Align it with the current beat and show the detected note name and octave. |

For a pattern such as `c d e d c`, singing D4 on beat four highlights only the second D4. Singing F4 on that beat places a marker at F4 beside the written D4, even though F4 never occurs in the exercise.

## Timing and pitch interpretation

- Use the player's repeat beat to locate the horizontal position. Use the detected pitch for the vertical position. Bar lines do not count as beats. Follow wrapped lines and keep the active beat visible on phones.
- Convert stable frequency estimates to the nearest note and octave using A4 = 440 Hz. Treat enharmonic equivalents such as C♯4 and D♭4 as the same pitch. Distinguish octaves.
- Compare against the displayed, transposed score. **Piano → Octave lower** lowers only the piano. Shift detected pitches up one octave for live feedback and history while preserving the written targets.
- Filter quiet and low-confidence input. Smooth brief fluctuations without carrying an old note into the next turn. Tune sensitivity with sustained notes, quick transitions, vibrato and background noise.
- Keep history in page memory only. Do not store audio, modify the exercise, assign a grade or include detections in saved exercises, files or links. Clearing live feedback never clears history.

## Implementation notes

[The workspace](../src/components/MusicNotation.tsx) currently passes −1 to [the score](../src/components/Score.tsx) during a repeat to suppress the piano highlight. The repeat beat and detected pitch are passed separately to [PitchFeedback](../src/components/PitchFeedback.tsx). [The player](../src/components/usePlayer.ts) controls the [microphone and Pitchy detector](../src/lib/singing.ts) at the existing turn boundaries.

Process microphone input locally. Do not record, upload or play it through the speakers. Indicate when the microphone is active, suspend input outside the singing window and release microphone resources when playback ends, the singer stops playback or leaves Practice. Permission prompts must never shorten an active turn.

## Acceptance checks

1. Enable Auto play and Pause to repeat, press Play and grant microphone access. Verify that sung notes appear automatically on every singing turn without further action. Denying access preserves playback and silent turns.
2. Verify that opening a shared link, using Edit preview or playing a sequence with no singing turn never requests microphone access.
3. Feed a steady 440 Hz test signal during a written A4. Verify the A4 highlight appears only during **Your turn**, including at 0.75× and 2× speed.
4. Feed a different pitch and verify the detected note and written target are both identifiable. Repeat with an accidental, a different octave and a note outside the exercise.
5. Verify that silence clears the marker and that stopping mid-turn removes the live marker and releases the microphone. No exercise detections appear during piano playback, the lead-in or after **Your turn** disappears.
6. Check repeated notes, transposition and the lower-piano setting. Verify the marker tracks the correct beat after a line wrap, scroll or screen rotation.
7. Verify English and Ukrainian labels and readable feedback at 320 and 390 CSS pixels. Confirm that saving, exporting and sharing leave no trace of the singer's audio or detected pitches.
8. Sing an incorrect note and correct it in the same beat. Verify that only the black target and green correction remain visible after silence and Stop.
9. Advance to another piece, replay and change transposition. Verify that earlier attempts retain their original pitch pairs. Check that clearing history removes all attempts and that a reload starts empty.
10. Play a simulated 1–3–5–3–1 vocal pattern with vibrato, a strong second harmonic and background noise. Verify one response per beat in C and D. Repeat an octave lower with a 160 ms delay. Verify five lower notes in order without duplicate notes at beat boundaries.
11. Feed only quiet input for a full turn. Keep all written targets and explain that no steady pitch was detected.
