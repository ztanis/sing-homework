# Sing Homework UI improvement plan

**First priority** — Make it possible to open a warm-up, adjust playback and sing through the first piece on a phone without hunting for controls. Then make creating and editing an exercise safer.

This review uses the existing 390 × 844 phone and 1280 × 800 desktop captures in `test-results` and the current React source. The checks below are proposed acceptance criteria. No live browser or assistive technology tests were run for this review.

## P0 — Keep controls reachable on phones

In `mobile.png`, the preset name breaks across five lines beside its badge, Export and Save. In `controls.png`, the octave setting extends off screen and Expand disappears beyond the piece header. The outer padding and card padding consume 112 of 390 pixels before any section padding. The playback row cannot wrap, and the piece container clips overflow.

- In [App.tsx](../src/App.tsx), use 12–16 px outer gutters and 12 px card padding on phones. Retain the centered desktop column. Keep Exercises visible beside the app title and group account, language and file actions in a labeled menu.
- In [MusicNotation.tsx](../src/components/MusicNotation.tsx), give the exercise title a full row. Put the badge and actions below it. Stack playback settings as label/control pairs, switching to columns when space permits. Keep the transpose value, minus, plus and reset together.
- Give each piece a first row with its name, Play/Stop and Edit. Put Copy and Delete inside the expanded editor. Allow only the staff to scroll horizontally. Show a subtle edge cue when more music lies off screen.

**Done when** at 320, 390 and 768 px in English and Ukrainian, the page has no horizontal overflow, every control is fully visible or reachable through a labeled menu, and a long title cannot displace actions. Check clipping separately from document width because hidden overflow can mask failures.

## P1 — Bring the music forward

The phone's first screen ends after the description. Even on desktop, the empty exercise in `variant.png` puts the first piece near the bottom of the viewport. Save guidance, notation help and the empty variants panel all precede it.

For an existing exercise, use this reading order.

1. Exercise title, source and teacher instructions.
2. Lyrics selection, speed and transpose. Put octave and autoplay in a clearly labeled playback settings disclosure on small screens.
3. Piece number, Play/Stop, Edit and score.
4. Additional pieces and Add Piece.

Keep teacher instructions readable. Move notation help beside the Notes field and storage guidance into Save. Hide the empty variant panel during practice. Keep Add variant available in editing. Use a neutral surface for settings and reserve a strong accent for Play. Keep a text label for Stop so playback state is clear without color.

**Done when** opening the README warm-up at 390 × 844 shows Play and the beginning of the staff without scrolling. A singer can select lipsroll, choose 0.75× and play without opening the editor. Verify that the current note remains visible through the last measure on a narrow screen.

## P1 — Start a clean, editable exercise

The desktop capture shows “Variant active” on a blank exercise with no variant to deselect. In `createNewExercise`, replacing the exercise leaves the selected variant and expanded pieces unchanged. The status checks only whether the index is non-null.

- Clear the variant on creation and show the status only when its index exists in the current exercise. Preserve valid selections from shared preset links.
- Expand Piece 1 and focus Notes on creation. Show a short matched example such as `c d e` and `Do Re Mi` beside the inputs. Keep the score preview close to them.
- Make the selected lyrics explicit with a check mark and a visible Original lyrics option. Move the adjacent × removal controls into editing to prevent accidental deletion while switching sounds.

**Done when** selecting a variant, collapsing Piece 1 and creating a new exercise produces focused blank fields with no stale status. Adding the first variant leaves the original lyrics selected until the user chooses otherwise.

## P1 — Make editing accessible and recoverable

The piece header uses a clickable div with an Expand span. The Delete handler immediately filters out the piece, including the last one. Adding a piece then computes its ID from an empty list.

- Use a native Edit button with `aria-expanded` and `aria-controls`. Give repeated actions names such as “Play piece 2”. Expose selected variants and on/off settings with `aria-pressed` or native controls. Restore visible focus on notation help.
- Offer Undo after deletion, restoring position, notes and lyrics. When the last piece is removed, provide an empty Piece 1 with a valid ID.
- Use a shared accessible dialog for Save, Copy, deletion confirmation where applicable and [sign-in](../src/components/AuthPanel.tsx). Give each a heading, move focus inside, contain Tab navigation, support Escape and return focus to the opener.

**Done when** keyboard users can edit the second piece, cancel Copy and resume at its trigger. Deleting and restoring the only piece preserves its content. Adding another piece produces a distinct finite ID.

## P2 — Explain sharing at the point of use

Export sits beside Save without explaining what a student receives. The [README](../README.md#save-and-share-homework) distinguishes preset links from custom exercise files.

Add a Share action. For an unchanged preset, offer **Copy practice link** and summarize the included playback settings. For edited or custom work, offer **Download exercise (.json)** with a brief reminder that students use Import and playback settings are separate. Keep local versus cloud storage information in Save.

**Done when** a copied preset link restores the chosen variant and speed in a fresh browser session, and an edited preset offers a file that imports with the edits intact.

## Verification

Extend [the Playwright suite](../e2e/exercises.spec.ts) beyond opening and closing Exercises. Cover the phone warm-up, variant reset, keyboard editing and last-piece recovery first. Capture both languages at phone and desktop widths with a long title and a multi-measure score. Manually check touch scrolling during playback, focus visibility, dialog announcements and the layout at 200% zoom.
