# Ship a Single-File AI HTML Tool on GitHub Pages

Built a small `index.html` tool with Claude, ChatGPT, or Cursor and want to send a working link to friends without leaking your personal API key or setting up a backend server?

This template contains one self-contained [`index.html`](index.html) file. There is no build step, no `package.json`, no backend proxy, and no `"Paste your OpenAI / Gemini API key"` box for visitors.

[**Try the live GitHub Pages demo**](https://yunongdai2005.github.io/single-file-ai-html/)

## How it works

Instead of hardcoding a secret key in browser JavaScript, [`index.html`](index.html) loads [`https://4o2.org/4o2.js`](https://4o2.org), a free, open, non-commercial passkey gateway for bounded client-side AI tasks:

- Visitors click your action button and verify once with a device passkey (no email address required).
- Prompts run in memory on shared free capacity (`store: false` upstream, zero prompt or IP logging).
- Your static HTML file stays safe to publish on GitHub Pages, Cloudflare Pages, Netlify, or Neocities.

## Publish your own in 60 seconds

### Option A: Ask your coding agent to wire it up

Click **Use this template** above, clone your new repo, replace the UI in `index.html` with your own tool idea, and paste this into Cursor, Claude Code, or Windsurf:

```text
Connect index.html to https://4o2.org so visitors on my GitHub Pages URL can run the AI action without pasting an API key.
```

### Option B: Do it by hand (3 steps)

1. **Test locally with zero setup**:
   ```sh
   python3 -m http.server 8000 --bind 127.0.0.1
   ```
   Open `http://127.0.0.1:8000`. Clicking the button provisions a temporary local task automatically.

2. **Turn on GitHub Pages**:
   In your repository on GitHub, open **Settings → Pages**, set **Source** to `Deploy from a branch`, and choose `main` / `/ (root)`.

3. **Register your public URL**:
   Paste `https://<your-username>.github.io/<your-repo>/` into [4o2.org/register](https://4o2.org/register), copy the two public IDs (`appId` and `taskId`), and paste them into `APP_ID` and `TASK_ID` in `index.html`:
   ```js
   const ai = O4O2.connect({ appId: "YOUR_APP_ID", slotId: "YOUR_TASK_ID" });
   const result = await ai.run(inputText, { autoAuthorize: true });
   ```

## More examples (React, Chrome extensions, Godot, Unity, SwiftUI)

See the main skill and multi-platform recipes at [YunongDai2005/4o2-skill](https://github.com/YunongDai2005/4o2-skill) and [4o2.org/docs](https://4o2.org/docs).

## License

[MIT](LICENSE)
