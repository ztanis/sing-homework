# Sing Homework redesign

A singer opening homework should see what to sing, hear the starting pitch and repeat a phrase without navigating an editor. A teacher should be able to switch to Edit and work on that same phrase without losing their place.

**Implemented app** · [Desktop practice](design/implemented/practice.png) · [Phone practice](design/implemented/mobile.png) · [Editor](design/implemented/edit.png)

**Original concept** · [Desktop practice](design/practice.png) · [Phone practice](design/mobile.png) · [Desktop editor](design/edit.png) · [HTML prototype](design/index.html)

## Practice

![Practice view with a score, player and list of six pieces](design/practice.png)

Open shared links and existing exercises in **Practice**. Give the numeric preset a readable display name such as “Five-note scale”. Keep the original pattern searchable in Exercises. The illustrated header uses sample English coaching text. In production, preserve the teacher’s instructions and language. Never replace them with generated guidance.

Show one score at a time. The piece list gives singers a way to jump directly to a comfortable range. Selecting a piece stops the previous one and updates the score, lyrics and range together. Play starts the selected piece. Stop returns to its beginning. With Auto play on, advance through the list once and stop at the end. Show the current note and elapsed time during playback.

### On a phone

<img src="design/mobile.png" width="390" alt="Phone practice view with the score and all primary settings above the piece list">

Keep Previous, Play and Next within thumb reach. Move the piece list below the player and put the less frequently used piano octave control in the phone menu under Playback. For longer pieces, wrap at bar lines where possible and follow the current measure during playback. Do not shrink lyrics to make a phrase fit.

## Edit

![Editor showing a live preview and the corresponding notes and lyrics](design/edit.png)

Keep the same exercise, selected piece and score position when switching modes. Stop audio on entry. Replace the player with Notes, Lyrics and Preview. Keep Add, Copy and variant management here. Selecting the exercise title or instructions in Edit should expose labeled fields with a visible edit affordance. New Exercise opens this mode directly.

Show **Save a copy** for presets and **Save changes** for owned exercises. Preserve unsaved edits when previewing in Practice. Before replacing a draft, offer Save, Discard and Cancel. Explain where the copy will be stored in the save dialog.

## Find and share homework

Exercises opens a searchable library with My exercises and Presets, plus New and Import. Show exercise name, piece count and range. If a search has no matches, offer Clear search. If an imported file fails, keep the current exercise open and explain what needs correcting. After saving, return to the same piece and offer Share.

## Visual and interaction rules

- Use warm off-white around a white score, dark ink for notation and violet for the primary action and selection. Pair selection color with a marker and accessible state. Keep the decorative waveform outside the score and hide it when space is tight.
- Use the serif heading only for exercise names. Use system text for controls and teacher instructions. Allow titles to wrap. Reserve at least 44 × 44 CSS pixels for touch actions.
- During audio loading, show “Preparing piano…” in place of Play. On failure, offer Retry and keep the sheet music usable. Announce playback errors and piece changes without announcing every note.

## Scope and evidence

The original concept images in this document show the standalone visual prototype. Open the HTML locally and switch between Practice and Edit. The score, times and controls are illustrative. Audio, editing, saving and sharing require implementation. Regenerate the images with `node specs/design/capture.cjs` using Playwright Chromium.

The following backlog translates the original UI review into implementation checks. The review used existing phone and desktop captures and React source. The React implementation was checked in Chromium at 320, 390, 768 and 1360 CSS pixels in both languages. Playback sequencing tests use silent audio fixtures. Live account sync, audible piano quality and assistive technology checks remain open.

## P0 — Keep controls reachable on phones

In `mobile.png`, the preset name breaks across five lines beside its badge, Export and Save. In `controls.png`, the octave setting extends off screen and Expand disappears beyond the piece header. The outer padding and card padding consume 112 of 390 pixels before any section padding. The playback row cannot wrap, and the piece container clips overflow.

- In [App.tsx](../src/App.tsx), use 12–16 px outer gutters and 12 px card padding on phones. Retain the centered desktop column. Keep Exercises visible beside the app title and group account, language and file actions in a labeled menu.
- In [MusicNotation.tsx](../src/components/MusicNotation.tsx), give the exercise title a full row. Put the badge and actions below it. Stack playback settings as label/control pairs, switching to columns when space permits. Keep the transpose value, minus, plus and reset together.
- Show the selected piece number and range above its staff. Keep Play/Stop below the staff and Edit in the mode switch. Put Copy and Delete in Edit. Allow only the staff to scroll horizontally. Show a subtle edge cue when more music lies off screen.

**Done when** at 320, 390 and 768 px in English and Ukrainian, the page has no horizontal overflow, every control is fully visible or reachable through a labeled menu, and a long title cannot displace actions. Check clipping separately from document width because hidden overflow can mask failures.

## P1 — Bring the music forward

The phone's first screen ends after the description. Even on desktop, the empty exercise in `variant.png` puts the first piece near the bottom of the viewport. Save guidance, notation help and the empty variants panel all precede it.

Keep teacher instructions above the score. Put lyrics selection, speed and transpose below the player. Keep notation help beside Notes in Edit and storage guidance inside Save. Hide empty variant management during practice.

**Done when** opening the README warm-up at 390 × 844 shows Play and the beginning of the staff without scrolling. A singer can select lipsroll, choose 0.75× and play without opening the editor. Verify that the current note remains visible through the last measure on a narrow screen.

## P1 — Start a clean, editable exercise

The desktop capture shows “Variant active” on a blank exercise with no variant to deselect. In `createNewExercise`, replacing the exercise leaves the selected variant and expanded pieces unchanged. The status checks only whether the index is non-null.

- Clear the variant on creation and show the status only when its index exists in the current exercise. Preserve valid selections from shared preset links.
- Expand Piece 1 and focus Notes on creation. Show a short matched example such as `c d e` and `Do Re Mi` beside the inputs. Keep the score preview close to them.
- Make the selected lyrics explicit with a check mark and a visible Original lyrics option. Move the adjacent × removal controls into editing to prevent accidental deletion while switching sounds.

**Done when** selecting a variant, collapsing Piece 1 and creating a new exercise produces focused blank fields with no stale status. Adding the first variant leaves the original lyrics selected until the user chooses otherwise.

## P1 — Make editing accessible and recoverable

The piece header uses a clickable div with an Expand span. The Delete handler immediately filters out the piece, including the last one. Adding a piece then computes its ID from an empty list.

- Use native buttons for the mode switch with an accessible selected state. Give repeated actions names such as “Play piece 2”. Expose selected variants and on/off settings with `aria-pressed` or native controls. Restore visible focus on notation help.
- Offer Undo after deletion, restoring position, notes and lyrics. When the last piece is removed, provide an empty Piece 1 with a valid ID.
- Use a shared accessible dialog for Save, Copy, deletion confirmation where applicable and [sign-in](../src/components/AuthPanel.tsx). Give each a heading, move focus inside, contain Tab navigation, support Escape and return focus to the opener.

**Done when** keyboard users can edit the second piece, cancel Copy and resume at its trigger. Deleting and restoring the only piece preserves its content. Adding another piece produces a distinct finite ID.

## P2 — Explain sharing at the point of use

Export sits beside Save without explaining what a student receives. The [README](../README.md#save-and-share-homework) distinguishes preset links from custom exercise files.

Add a Share action. For an unchanged preset, offer **Copy practice link** and summarize the included playback settings. For edited or custom work, offer **Download exercise (.json)** with a brief reminder that students use Import and playback settings are separate. Keep local versus cloud storage information in Save.

**Done when** a copied preset link restores the chosen variant and speed in a fresh browser session, and an edited preset offers a file that imports with the edits intact.

## Verification

Extend [the Playwright suite](../e2e/exercises.spec.ts) beyond opening and closing Exercises. Cover the phone warm-up, variant reset, keyboard editing and last-piece recovery first. Capture both languages at phone and desktop widths with a long title and a multi-measure score. Manually check touch scrolling during playback, focus visibility, dialog announcements and the layout at 200% zoom.
