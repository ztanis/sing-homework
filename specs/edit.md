# Edit

[Practice](practice.md) · [Exercise list](exercise-list.md) · [Editor screenshot](design/implemented/edit.png) · [Exercise structure](change-request-exercise-structure.md)

Edit lets a teacher or singer change an exercise while viewing the score for the selected piece. It works in English and Ukrainian, with or without an account.

## Entering and leaving

- **Edit** stops playback and keeps the current exercise and piece. The editor uses the written notes and original lyrics even when Practice has a transpose offset or lyrics variant selected.
- **Exercises → New Exercise** opens Edit with one blank piece, focuses Notes and clears the previous lyrics selection.
- **Practice** stops preview and shows the draft with the practice settings reapplied. Switching modes does not save to the library.
- The browser stores the working exercise under `currentExercise`. Opening a cloud practice link leaves that draft intact. Edits to a linked exercise stay in the tab until the student saves a copy. The app marks changed content as **Unsaved**. Replacing a changed draft invokes the [save, discard or cancel flow](exercise-list.md#replacing-a-draft).

## Writing a piece

Editing Notes or Lyrics stops preview and updates the score immediately. **Notation help** explains the input format.

| Field | Current behavior |
| --- | --- |
| Notes | Separate tokens with whitespace. Use lowercase a–g, an optional sharp or flat and an optional octave from 2 through 7. The default octave is 4. Examples include c, f#4, eb3 and bb. |
| Measures | A standalone vertical bar separates measures. The renderer also starts a new measure after four notes. Each note lasts one beat. |
| Lyrics | Optional. Each whitespace-separated word or syllable maps to one pitch in sequence. Standalone bars are ignored. Missing syllables leave notes unlabeled. Extra syllables do not appear in the score. |

For example, enter `c d e f | g f e d | c` in Notes and `Do Re Mi Fa | Sol Fa Mi Re | Do` in Lyrics. The preview shows nine notes spanning C4–G4.

An invalid note reports the token and its one-based position. Empty input or bars alone produce an empty-note message. Both cases disable **Preview** and **Copy piece**. The save dialog still permits saving a draft containing incomplete pieces.

**Preview** plays only the selected piece using the current speed and piano octave. It ignores Practice transposition, lyrics overrides and Auto play. **Stop** ends preview.

## Managing pieces

| Action | Result |
| --- | --- |
| Select a row | Stop playback and show that piece in the editor. |
| Add | Append and select a blank piece, then focus Notes. |
| Copy piece | Choose an integer step from −12 to +12 semitones and 1–99 copies. Defaults are 0 and 1. Insert the copies immediately after the source and select the first copy. |
| Delete | Immediately remove the selected piece. Select the piece now at that position, or the preceding piece if the last was removed. Deleting the only piece leaves a blank Piece 1. |
| Undo deletion | Restore the previous piece list and selection. Another change to the pieces, a successful save or opening another exercise clears this single undo opportunity. |

Copy preserves lyrics and bar lines. Each copy advances by another step from the original. For example, copying `c d e` twice at +1 produces `c#4 d#4 f4` and `d4 e4 f#4`. If any copy exceeds the supported octave range, the dialog reports an error and inserts none.

## Exercise details and variations

The pencil beside the title opens the name and instructions. **Apply** updates the draft. The name must contain non-whitespace text. Instructions are optional.

**Variations** manages exercise-wide singing techniques. Choose a default with the radio button. Add or edit a named variation, write optional guidance and preview original lyrics, custom syllables or no syllables. Select another default before removing the current default. Removing the active choice restores the default. Save the exercise to keep these edits.

## Saving

The save dialog allows changes to the name and instructions and identifies the storage destination. The submit button is disabled while busy or when the trimmed name is empty.

- **Save a copy** creates a separate exercise from a preset. The built-in version remains available.
- **Save** creates a library entry for a new or imported draft. **Save changes** updates a saved entry in the same storage destination.
- Signed-out saves use this browser. Signed-in saves go to the account. Saving a local exercise while signed in creates a cloud entry and retains the local one. Saving a cloud draft while signed out creates a local copy.
- Success normally opens Practice on the same piece and displays a saved message. If a replacement was pending, the app opens that destination instead. A failed save keeps the dialog open with the error.

## Acceptance checks

1. Select Piece 2 in Practice, open Edit, change its lyrics and switch modes twice. The piece and edit persist.
2. Delete the only piece and undo. Verify that notes and lyrics return. Add another piece and confirm that each row selects its own content.
3. Copy a valid piece with a positive step and verify cumulative transposition. Try copying `b7` at +1 and verify no insertion.
4. Save an edited preset under a new name. Reopen both versions from Exercises and verify their contents independently.

See [workspace](../src/components/MusicNotation.tsx), [notation parsing](../src/lib/music.ts), [storage](../src/components/useExercises.ts) and [browser tests](../e2e/workspace.spec.ts).
