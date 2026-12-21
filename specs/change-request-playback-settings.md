# Change request — Collapsible playback settings

**Status** Implemented · **Area** [Practice](practice.md#playback)

## User need

As a singer, I want the score and playback buttons to stay in view when I don't need to adjust settings. When I do, I want to find every playback setting in the same place without rotating my phone.

## Previous behavior and portrait issue

Open **Five-note scale** in Practice at 390 × 844. The player shows Sing with, Speed and Transpose. Piano is missing from that row. Rotate to 844 × 390 and Piano appears beside the other controls.

The trigger is viewport width. At 700 CSS pixels or narrower, [the stylesheet](../src/index.css) hides the last settings label and [the header](../src/components/WorkspaceHeader.tsx) offers Piano inside its menu. This makes the control hard to discover in portrait.

## Requested behavior

1. Start with playback settings collapsed on desktop and mobile, including when opening a shared practice link. Keep the current setting values active.
2. Place a gear button at the right end of the playback row, after **Next**. Keep Previous, Play/Stop and Next visible. The gear remains available even when Next is disabled.
3. Clicking or tapping the gear expands an inline panel immediately below the playback row. Activating it again collapses the panel and reclaims the space.
4. Show **Sing with** when the exercise has lyrics variants, followed by **Speed**, **Transpose** and **Piano**. Piano offers **As written** and **Octave lower** at every viewport width. In Practice, use this panel as the single location for Piano.
5. Opening or closing the panel leaves playback, selection and setting values unchanged. Keep the panel state when changing pieces or rotating the device. Changing a setting continues to stop playback as it does today.

**Scope assumption** — Auto play stays beside Pieces. The Edit preview and its existing controls remain unchanged. Sharing continues to include playback values and omits the panel's open or closed state.

## Layout and accessibility

- Allow settings to stack on narrow screens. Keep the playback row and panel within the player width without clipping or horizontal page scrolling.
- Give the gear a 44 × 44 CSS pixel minimum target, visible keyboard focus and a localized accessible name such as “Playback settings” or “Налаштування відтворення”.
- Use a native button with `aria-expanded` and `aria-controls`. Enter and Space toggle the panel. Collapsed controls are outside the tab order.

## Acceptance checks

| Scenario | Expected result |
| --- | --- |
| Open Five-note scale on desktop and at 390 × 844 | Only the playback controls and gear appear in the playback row. The settings panel starts closed. |
| Expand at 320 and 390 pixels wide in English and Ukrainian | All four settings are reachable without opening the header menu or rotating the phone. No controls overlap or extend beyond the player. |
| Select Octave lower in portrait, collapse, reopen and rotate to landscape and back | Piano remains set to Octave lower. The open panel stays open across rotation. The piano sounds an octave lower while the written notes stay unchanged. |
| Toggle settings during playback | Playback continues without restarting. Changing Speed then stops playback. |
| Open an exercise without variants and select the last piece | Next is disabled. The gear still opens Speed, Transpose and Piano. Sing with is absent. |
| Open a preset link containing `octaveLower=1&speed=0.75` | Settings start collapsed. Expanding reveals Octave lower and 0.75×. |
| Navigate with Tab, Enter and Space | The button announces its state, toggles with either key and skips hidden controls when collapsed. |

See the updated [Practice spec](practice.md), [README](../README.md#try-a-warm-up) and existing [mobile](../e2e/mobile.spec.ts) and [workspace](../e2e/workspace.spec.ts) tests.
