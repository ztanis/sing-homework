# Exercise patterns, variations and teacher lists

[Implementation tasks](tasks-exercise-structure.md) · [Practice](practice.md) · [Edit](edit.md) · [Exercises](exercise-list.md) · [Sharing](change-request-exercise-sharing.md)

Existing playback and draft protection rules continue to apply.

## What the singer practices

An **exercise** is one melody or pattern, such as 1–2–3–2–1. Its ordered **pieces** contain the written notes and optional original lyrics. A teacher can write the same pattern in several keys as successive pieces.

A **variation** tells the singer how to perform that pattern across all pieces. Each exercise has at least one variation and exactly one saved default. Changing variation keeps the notes, rhythm, keys and piece order intact.

For example, the exercise **1–2–3–2–1** has the description “Keep the steps even on the way up and back down.” Its teacher might configure these choices.

| Sing with | Under the five notes | Optional variation description |
| --- | --- | --- |
| Lip roll (default) | No syllables | Find the starting pitch, then keep the trill steady as you move between chest and head voice. |
| Humming (mormorando) | No syllables | Hum gently with your lips together. |
| Rolled R | No syllables | Sustain one continuous rrrr. |
| Iiii | i i i i i | |
| Mi–me–ma–mo–mu | mi me ma mo mu | Change vowel on each note. |

Both descriptions are optional plain text. Reuse the exercise description currently shown as instructions. Keep technique advice with the variation so it changes when the singer switches.

## Practice

Place **Sing with** immediately above the score, outside the settings panel. Show the selected name and a dropdown when there are alternatives. Mark the default in the menu. For one choice show its name as text, omitting a redundant Original lyrics label when it has no guidance. Keep the exercise description in the banner and show the selected variation description directly below its name. Omit empty rows. Collapse long descriptions after two lines with **Show more** and **Show less**.

- Opening from Exercises or a teacher list selects the saved default on Piece 1. A valid explicit choice in a practice link takes priority. A missing or removed choice falls back to the default.
- Switching variations stops playback and any repeat turn, updates syllables and guidance together, and preserves piece and playback settings. Keep the choice across pieces and mode changes. It never marks the draft dirty or changes the saved default.
- On phones, use a full-width selector and keep playback controls reachable. Support keyboard selection, visible focus and a screen-reader label that includes the current choice. Keep focus on the selector after changes.

## Edit

Replace **Manage lyrics variants** with **Variations**. Start new exercises with **Original lyrics** selected as default. Show each name, a default radio button, **Edit** and **Remove**. **Add variation** opens a form with a required name, optional description and one score option.

| Score option | Behavior |
| --- | --- |
| Original lyrics | Use each piece’s own lyrics. |
| Custom syllables | Require nonblank text. Apply the existing variant alignment rules separately to each piece. |
| No syllables | Leave the space under the notes clear for a sustained sound or technique. |

Preview the current piece with the proposed choice before saving the form. Cancel leaves the draft unchanged. Trim names and reject blank or duplicate names ignoring case. Adding a choice keeps the current default. Disable removal of the last choice. Require choosing another default before removing the default. Removing the active choice selects the default. Save variation edits with the exercise through the existing save flow. Keep the exercise description editable there.

## Teacher workflow

In **Exercises**, show **My lists** above **My exercises** for signed-in owners. Keep **New list** beside the section heading even when empty. Signed-out users can still open shared lists. A list is an ordered set of references to exercises. It has a required name and can be shared with one or several students.

1. Choose **New list**, enter a name and select **Add exercises**. Reuse library search and multiselect rows for presets and the teacher’s saved cloud exercises. For a local exercise offer **Save to cloud** first. Canceling the save leaves the list draft intact.
2. Review numbered rows showing the exercise name and default variation. Prevent duplicate additions. Offer **Move up**, **Move down** and **Remove** with accessible names including the exercise title. Removing a row affects only this list.
3. Enable **Save list** with a trimmed name and at least one available entry. Preserve edits on failure and confirm before discarding unsaved changes. After saving, offer **Copy list link** with a selectable URL fallback. Explain that anyone with the link can practice the list and will see future saved updates. Keep student details out of shared titles.
4. Reopen a list to practice, edit, copy its link or delete it. Confirm deletion and explain that the link will stop working. Keep all exercises and independent practice links intact.

## Student workflow

1. Open a list link signed out. Show the list title, count and ordered exercises in the existing Exercises dialog. Show each default variation and a **Start practice** action for the first available exercise. Any available row can also be opened directly. Opening a link alone starts no audio or microphone.
2. After successful resolution, automatically remember the list under **Shared lists** in Exercises on this browser. Reopening the link moves it to the top without duplication. Owners see their own list only in My lists. Show a brief confirmation on first visit. If storage fails, allow practice and explain that the link should be bookmarked.
3. In Practice show **Back to [list name]** and the exercise position. Return to the same row and scroll position. After the last piece offer **Next exercise** or **Back to list** at the end. Keep Previous, Next and Auto play scoped to pieces. Use the existing unsaved-changes prompt before replacing a draft.
4. Search across list titles and member exercise names using existing library matching rules. Show each matching list once. Opening it preserves teacher order. **Remove from this browser** forgets the shortcut. Opening the link again restores it. Shared exercises never become owned copies automatically.

On narrow screens use the full dialog width and stack row actions below long names. Restore focus after closing dialogs and announce reorder results. Provide English and Ukrainian copy for all states.

## Storage and access

- Store variations as ordered records with stable IDs, name, optional description, score option and custom text where applicable. Persist a valid `defaultVariationId`. Validate on save and import. Preserve IDs on rename and reorder.
- Normalize legacy data to an Original lyrics default plus one custom choice per existing `variants` string. Keep the original text, derive distinct names and retain the old zero-based index mapping for existing links. Use stable IDs for new explicit selections, including a nondefault Original lyrics choice. Round-trip descriptions and defaults through presets, browser storage, cloud and development JSON.
- Store owner, name, ordered preset slugs or cloud IDs, and a unique unguessable share token on the server. Use `#list=<token>`. Validate ownership and membership on writes. Only owners can enumerate or manage their lists. Resolve a token to read-only practice content for current members only. Exclude private account fields and independent cloud share tokens.
- Store shared shortcuts by token locally. Refresh on open so edits to order, exercises and defaults appear without resending the link. On network failure retain the shortcut and offer **Retry**. For an invalid or deleted list show **List unavailable** and allow removal of a remembered shortcut. Never substitute another exercise.
- Mark deleted members **Exercise unavailable** and skip them in Start and Next exercise. Owners can remove stale rows. If none remain, disable Start and explain why. Keep the list accessible for repair.
