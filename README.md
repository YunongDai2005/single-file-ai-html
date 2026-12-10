# Ship a Single-File AI HTML Tool on GitHub Pages

Built a small `index.html` tool with Claude, ChatGPT, or Cursor and want to send a working link to friends without leaking your personal API key or setting up a backend server?

This template contains one self-contained [`index.html`](index.html) file. There is no build step, no `package.json`, no backend proxy, and no `"Paste your OpenAI / Gemini API key"` box for visitors.

[**Try the live GitHub Pages demo**](https://yunongdai2005.github.io/single-file-ai-html/)

## How it works

Instead of hardcoding a secret key in browser JavaScript, [`index.html`](index.html) loads [`https://4o2.org/4o2.js`](https://4o2.org), a free, open, non-commercial gateway for small, interactive AI tasks.

- Light tasks start silently when visitors click. They use a single public task ID.
- 4O2 forwards inputs to the selected model provider and keeps no inference prompts or raw IP logs. [Privacy](https://4o2.org/privacy)
- Your static HTML file stays safe to publish on GitHub Pages, Cloudflare Pages, Netlify, or Neocities.

## Publish your own in 60 seconds

### Option A: Ask your coding agent to wire it up

Click **Use this template** above, clone your new repo, replace the UI in `index.html` with your own tool idea, and paste this into Cursor, Claude Code, or Windsurf:

```text
Connect index.html to https://4o2.org with one task ID so visitors can run this light task silently. Use URL-free registration and replace the demo TASK_ID with my own.
```

### Option B: Do it by hand (3 steps)

1. **Test locally with zero setup**:
   ```sh
   python3 -m http.server 8000 --bind 127.0.0.1
   ```
   Open `http://127.0.0.1:8000`. The button sets up a local-development task automatically and runs it through the shared pool.

2. **Turn on GitHub Pages**:
   In your repository on GitHub, open **Settings → Pages**, set **Source** to `Deploy from a branch`, and choose `main` / `/ (root)`.

3. **Replace the demo task ID.**
   In [4o2.org/register](https://4o2.org/register), open **Create a task directly**, name your project, and describe what the action does. Leave the URL blank to start. Paste your own public task ID over `TASK_ID` in `index.html` and commit it to your Pages branch.
   ```js
   const ai = O4O2.connect(TASK_ID);
   const result = await ai.run(inputText);
   ```

Adding a public project URL later gives access to more of the shared pool and enables optional Passkey features such as `ai.keep()` for cross-device saves.

## More examples (React, Chrome extensions, Godot, Unity, SwiftUI)

See the main skill and multi-platform recipes at [YunongDai2005/4o2-skill](https://github.com/YunongDai2005/4o2-skill) and [4o2.org/docs](https://4o2.org/docs).

## License

[MIT](LICENSE)
