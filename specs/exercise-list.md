# Exercise list

[Practice](practice.md) · [Edit](edit.md) · [Exercise structure](change-request-exercise-structure.md)

**Exercises** opens the library from either mode. The library lists complete exercises. The **Pieces** panel inside the workspace navigates the parts of one exercise.

## Exercise types

| Source | Storage and access | Sharing |
| --- | --- | --- |
| Preset | The platform provides these exercises to everyone on any device, without sign-in. | Anyone can share a practice link. |
| Cloud | The server stores the exercise. Only the teacher who owns it can see it in My exercises and manage the original. | The teacher can share a link containing a unique ID. Anyone with the link can open that exercise in Practice without signing in. |
| In memory | The browser stores the exercise locally for personal use. Clearing site data deletes it. | Sharing is unavailable. The teacher can save a separate cloud copy to share. |

See [Practice sharing](practice.md#sharing) and the [sharing change request](change-request-exercise-sharing.md).

## Teacher lists

Sign in and choose **New list** in **Exercises**. Once you have a list, this button appears on the **Lists** tab. Name the list, select presets and cloud exercises, arrange them with the arrow buttons and choose **Save list**. **Copy list link** shares the latest saved order and content. Deleting a list leaves its exercises intact.

Open a list link without signing in to see the ordered exercises and their defaults. **Start practice** skips unavailable rows. The browser remembers successfully opened links under **Shared lists**. Search matches list names and member titles. Removing a shortcut leaves the teacher’s list intact.

## Opening and searching

Opening the dialog stops playback and clears the previous search. The close button or Escape returns to the current workspace without changing the selected exercise, piece or mode. Playback stays stopped.

| Group | Contents and order |
| --- | --- |
| My exercises | Signed-out users see exercises saved in this browser. Recently opened or saved exercises appear first. Remaining cloud entries precede local entries. |
| Presets | **Daily warm-up** presents six exercises in practice order. **More exercises** lists the remaining presets alphabetically and opens automatically when one is selected. Presets can be opened and copied but cannot be deleted. |

Presets use the singer’s app language, including when opened from a practice link or a shared list. Changing languages updates the title, guidance, variation names and sung syllables while keeping the same piece. If the variation is unavailable in the new language, the preset uses its default. Edited drafts and saved copies keep their own text.

Daily warm-up rows show a suggested variation below the title. Other rows show only the title. A checkmark highlights the current exercise. The browser remembers the selected tab. The library hides **My exercises** and **Lists** when empty. If the remembered tab is unavailable, the library opens **My exercises** when it has entries and **Presets** otherwise. On phones the picker fills the screen. Only the results scroll.

Use **⋯** on a personal exercise to edit, duplicate or delete it. Duplicate opens an unsaved copy in Edit.

Search filters across all three tabs as the user types. It trims surrounding whitespace and matches substrings without regard to case. Both preset titles and the link identifier are searchable in either language. For example, `Five-note`, `П’ятиступенева` and `1-2-3-4-5-4-3-2-1` find the same preset. Descriptions and lyrics are outside the search.

Empty groups are hidden. When no group matches, the dialog displays a message and **Clear search**. A loading indicator appears while the account library loads. A failed fetch displays an error while local entries and presets remain available.

## Opening, creating and importing

| Action | Destination |
| --- | --- |
| Choose an exercise | Open Piece 1 in Practice with the selected exercise's saved content. |
| New Exercise | Open Edit with a new name, one blank piece and focus in Notes. |
| Import | Choose a JSON file. A valid file opens as a new local draft in Practice on Piece 1. Saving adds it to My exercises. |

On successful replacement, the library closes and the previous deletion undo is cleared. Daily warm-up opens the suggested variation. Search results, teacher lists and other rows use the saved default. Speed, transpose, piano octave and Auto play carry over. A [practice link](practice.md#sharing) instead supplies its own settings.

## Replacing a draft

Selecting another exercise, starting a new one or importing a valid file while the current exercise has unsaved changes opens **Save changes before leaving?** The app retains the requested destination until the user decides.

- **Save**, **Save changes** or **Save a copy** opens the [save dialog](edit.md#saving). Only a successful save continues to the pending destination.
- **Discard** opens the destination without saving the current changes.
- **Cancel** or closing the prompt keeps the working exercise and cancels the navigation.

This prompt covers in-app replacement. Opening a preset URL on a fresh page load takes precedence over the stored working exercise.

## Import

Show Import and the file picker only on the local development server when `export_import_enabled=true`. The flag defaults to false. Production builds always omit these controls. The import checks below assume the flag is enabled.

New files store named `variations` and a matching `defaultVariationId`. See the [three-note example](../src/exercises/presets/1-2-3-2-1.json). Older files with a string array still load with Original lyrics as default.

```json
{
  "name": "Morning scale",
  "description": "Sing once slowly, then repeat.",
  "variants": ["La La La"],
  "pieces": [
    { "noteInput": "c d e", "lyricsInput": "Do Re Mi" }
  ]
}
```

- The root must have a nonblank string name and a nonempty pieces array. Each piece needs a string `noteInput` or a legacy `notes` array. The importer also accepts legacy `lyrics` arrays. Missing lyrics become empty text.
- The importer assigns a new exercise ID, creation time and sequential piece IDs. It ignores imported ownership and playback settings. Legacy note tokens such as `C/4` normalize to `c4`.
- Import checks the file structure. The editor and player validate the actual note tokens. A structurally valid file may open with an invalid-note message.
- Canceling the file picker leaves the dialog unchanged. Unreadable, malformed or structurally invalid files show an error in the library and preserve the current exercise.

## Deleting a saved exercise

Choosing Delete from a personal row’s menu opens a confirmation naming the exercise. Closing the confirmation returns to the list. Confirming removes a local entry from this browser or requests deletion from the signed-in account. While the request is busy, the confirmation controls are disabled. Failure leaves the dialog open with an error.

After success the list reopens. Deleting the current unchanged exercise loads the first preset behind the dialog. If that exercise has unsaved changes, the working draft remains open. Deleting a different exercise leaves the workspace unchanged. Library deletion has no undo. The undo in Edit applies only to pieces.

## Acceptance checks

1. Open Exercises from Edit, search for a nonexistent name, clear the search and close. Verify the same piece and mode remain selected.
2. Search by the numeric pattern and by Five-note scale. Both searches find the preset, and its row has no delete button.
3. Edit a note, choose New Exercise and cancel the replacement prompt. Verify the note remains. Repeat and discard to reach a blank editor.
4. Import the example above and verify the C4–E4 range in the workspace. Save it, reopen it from My exercises and confirm that the lyrics and variant survived.
5. Import a file with an empty pieces array. Verify the error appears and the previous exercise remains intact.
6. Cancel deletion of a personal exercise and verify it remains listed. Confirm deletion and verify that the entry disappears.

See [library UI](../src/components/MusicNotation.tsx), [storage](../src/components/useExercises.ts), [cloud operations](../src/lib/exercisesApi.ts), [library tests](../e2e/exercises.spec.ts) and [workflow tests](../e2e/workspace.spec.ts).
