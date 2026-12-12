# White Elephant Game Manager

A static, browser-based White Elephant exchange manager. No build step, package manager, server, database, or GitHub Actions workflow is required.

## Files

- `index.html` — app entry point
- `styles.css` — responsive interface
- `app.js` — setup, live game, gift table, history, import/export, and controls
- `game-engine.js` — turn, steal-chain, ownership, and house-rule logic
- `manifest.webmanifest`, `service-worker.js`, `favicon.svg` — optional install/offline support

## Deploy with GitHub Pages manually

1. Open the repository **Settings**.
2. Select **Pages** in the left sidebar.
3. Under **Build and deployment**, choose **Deploy from a branch**.
4. Select branch **main** and folder **/(root)**.
5. Click **Save**.
6. Wait for GitHub Pages to publish. The site URL will be shown in the Pages settings, typically `https://ja3297.github.io/white-elephant/`.

There is deliberately no GitHub Actions deployment workflow in this repository. This prevents automatic deployment runs and their notification emails.

## Run locally

Open `index.html` in a browser. For service-worker testing, use a local static server (for example, `python -m http.server 8000`) and visit `http://localhost:8000`.

## Game behavior

The default rules implement the supplied exchange rules: numbered turns, new-gift choices, steals, previous-ownership restriction, the Rule 7 chain limit (two steals), Player #1's final bonus turn, and optional post-game voluntary trades. Additional sliders add configurable caps and gift protection.

Game state autosaves in the browser's local storage. Use Export Game and Import Game to transfer it between browsers/devices. There is no cloud synchronization.
