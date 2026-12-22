# Change request — Exercise sharing

Apply the [exercise types](exercise-list.md#exercise-types) to [Practice sharing](practice.md#sharing).

## Requested changes

1. Disable **Share** for signed-out users working on **In memory** exercises and local drafts. Offer neither a link nor a JSON file through Share. Explain how to save a cloud copy. Signing in alone leaves the local exercise private.
2. Let the teacher choose **Copy practice link** for a saved **Cloud** exercise. Include a unique, unguessable ID in the link and tell the teacher that anyone with the link can practice the exercise. Resolve the ID on the server without requiring a student account. Limit access to the linked exercise and reserve updates and deletion for the owner.

Keep existing preset links and their playback settings working.

## Acceptance checks

1. Save locally, reload and sign in. Verify sharing stays disabled for the local entry. Save a cloud copy and verify that only the copy becomes shareable.
2. Open the cloud link in a signed-out browser and forward it to a second browser. Both can practice the saved exercise. Neither can list the teacher’s other exercises or modify the original.
3. Try an unknown ID or a link to a deleted exercise. Show that the exercise is unavailable without opening another exercise.
4. Open an existing preset link in a fresh browser and verify the selected variant and playback speed.

## Change request — Save to cloud from Practice

When a signed-in teacher opens an **In memory** exercise or local draft, replace the disabled **Share** button with **Save to cloud**. On narrow screens use a cloud upload icon with the same accessible name. Open the save dialog so the teacher can review the name and description before uploading.

### Acceptance checks

1. Signing in shows **Save to cloud** without uploading anything. Canceling leaves the local exercise open.
2. On failure, show the error and allow retry. Keep the local copy unchanged.
3. On success, open the new cloud copy in Practice with **Share** available. Reopening the local entry still offers **Save to cloud**.
