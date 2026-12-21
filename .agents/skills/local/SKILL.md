---
name: local
description: Start, reopen, or restart the Sing Homework Vite development server and open the app in the default browser. Use for local app launch requests in this repository.
---

# Run Sing Homework

Work from the repository root. Use http://localhost:5173/ to preserve browser storage across launches.

1. Inspect listeners with `lsof -nP -iTCP:5173 -sTCP:LISTEN`. Verify the Vite command with `ps -p PID -o command=` and this checkout's working directory with `lsof -a -p PID -d cwd -Fn`. If an unrelated or unidentified process owns the port, leave it alone and report the conflict.
2. For `$local`, reuse a healthy matching server. For `$local restart` or an explicit restart, send SIGTERM only to the verified Vite listener and wait up to 10 seconds for the port to clear. If still occupied, report the blocker.
3. If no server is running, use Node.js 22+ and run `npm ci` if dependencies are missing. Start `npm run dev -- --host localhost --port 5173 --strictPort` in a persistent terminal session. Leave it running.
4. Poll `curl -fsS --max-time 2 http://localhost:5173/` for up to 30 seconds. Confirm the HTML contains `<title>Sing Homework</title>`. On failure, inspect server output and report the error.
5. On macOS run `open http://localhost:5173/` with GUI permission. Use the system default URL opener on other platforms. Report the URL, whether the server was started, reused or restarted, and any browser launch failure.
