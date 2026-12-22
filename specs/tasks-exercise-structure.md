# Exercise structure implementation tasks

[Product and UX specification](change-request-exercise-structure.md)

## Patterns and variations

- [x] **ES-1 · Model and migration** — Extend [Exercise](../src/types/exercise.ts). Implement shared normalization and validation for presets, local drafts, cloud records and JSON. Add fixtures for missing variants, repeated labels and invalid defaults. Verify legacy content survives save and reload.
- [x] **ES-2 · Practice links** — Resolve stable variation IDs and legacy indices. Test that the existing five-note link with `variant=1` still selects Lip roll, other playback settings survive and unknown IDs use the saved default.
- [x] **ES-3 · Editor** — Build the variation form, score preview, default selection and removal safeguards. Test cancel, dirty state, copy and reopen. Configure the five-step example in the spec as a fixture.
- [x] **ES-4 · Practice** — Move Sing with above the score, render both descriptions and implement all three lyric modes. Verify a switch on Piece 2 during a repeat stops playback, retains settings and changes neither notes nor saved default.

## Teacher and student lists

- [x] **ES-5 · Persistence** — Add a Supabase migration, update [schema](../supabase/schema.sql) and extend the [API](../src/lib/exercisesApi.ts). Save ordered membership atomically. Test owner access, foreign exercise rejection, signed-out resolution, stale entries and deletion with two teachers and a signed-out reader.
- [x] **ES-6 · Teacher library** — Add My lists, creation, search, multiselect, local-to-cloud save, reorder, editing, sharing and deletion. Test failed saves, duplicate prevention, clipboard fallback and unchanged independent exercise links.
- [x] **ES-7 · Shared library** — Resolve list links before startup fallback. Implement browser shortcuts, deduplication, search, refresh, retry and removal. Test first visit, reload, another browser, unavailable storage, offline retry and a deleted list.
- [x] **ES-8 · Practice navigation** — Preserve list context, focus and scroll. Implement Start, Back and Next exercise with draft protection. Test skipped entries, all unavailable, final piece and no automatic advance between exercises.

## Release checks

- [x] **ES-9 · UX review** — Verify English and Ukrainian on desktop and phone with long names, absent descriptions, keyboard-only navigation, screen-reader labels and visible focus.
- [x] **ES-10 · End-to-end** — Share a two-exercise list. Open signed out, switch variations, return through Exercises and verify the default resets. Reorder and change a default as teacher. Reopen the same shortcut and verify both updates. Delete the list and verify the link fails while exercises remain available independently.
- [x] **ES-11 · Regression** — Run `npm run build` and `npm run test:e2e`. Update the current Practice, Edit and Exercises documentation and screenshots once the feature ships.


## Verification scope

The [browser tests](../e2e/structure.spec.ts) exercise the UI with mocked Supabase responses. The migration and access policies were checked separately with isolated PostgreSQL roles in PGlite. The production build and browser regression suite passed. Mobile layout checks cover English and Ukrainian. Accessibility checks use keyboard input, focus and accessible names. The migration was applied to the connected Supabase project and the list query succeeded under the authenticated role. A physical screen reader remains unverified.

Existing databases need the [list migration](../supabase/migrations/20261222175830_exercise_lists.sql) before enabling lists. Fresh installations can use the full schema.
