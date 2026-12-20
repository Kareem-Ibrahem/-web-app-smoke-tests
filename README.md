# Chat Desk | Web App Smoke Tests

A small, original browser demo and its automated functional release checks. The demo has no real authentication, backend, persistent storage, credentials, or shared chat. All messages are stored only in the current page; leaving clears them.

## Run

Open `index.html` in a browser to try the chat manually. For automated checks, install Node.js 18+ and Chromium, then run:

```sh
node run-smoke.mjs
```

Set `CHROMIUM_PATH` to the browser executable if Chromium is not on your PATH as `chromium`. The runner starts an ephemeral loopback server and a disposable browser profile. It prints each check and exits nonzero if the page fails to report completion or a check fails. No npm dependencies or third-party tests are required. To view the test report manually, serve the repository on localhost and open `smoke.html`; use a local server because browser file origins can restrict iframe access.

The app event handlers also have a dependency-free check that needs no browser: `node --test test-app.mjs`. Its DOM fixture tests handler logic only; it is not a substitute for the Chromium smoke suite.

## Smoke coverage

| Check | Expected behaviour |
|---|---|
| Initial page | Chat is hidden until a display name is accepted. |
| Blank display name | An inline error appears without entering the room. |
| Join | The room opens, shows the display name and focuses the composer. |
| Send | The message and author appear; the composer clears. |
| Blank message | The draft is rejected without a new message. |
| Retry | A valid draft clears the previous error and sends. |
| Leave | The app returns to entry and clears the conversation. |

The browser tests check the UI using form interactions and DOM outcomes. They do not test networking, multiple users, or a production service.
