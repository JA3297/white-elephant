# White Elephant Game Manager

A static, browser-based White Elephant exchange manager. No build step, package manager, server, database, or GitHub Actions workflow is required.

## Gift handling

- Enter player names; the app automatically creates one numbered gift for each player.
- Gift names are **not** entered during setup.
- When a player chooses an unopened gift, enter its revealed name. The app associates that description with its gift number.
- Steal choices identify the gift number, revealed description, and current holder together.
- The live gift table shows the unopened pool, revealed gifts, and their current owners.

## TV / AirPlay presentation

Select **TV mode** in the header during the game. It enlarges the active turn, player name, gift board, and steal controls for viewing across a room. It attempts to enter browser full-screen where supported; the presentation layout also works when full-screen is unavailable. AirPlay or screen mirroring can then mirror the browser to a television.

## Deploy with GitHub Pages manually

1. Open the repository **Settings**.
2. Select **Pages** in the left sidebar.
3. Under **Build and deployment**, choose **Deploy from a branch**.
4. Select branch **main** and folder **/(root)**.
5. Click **Save**.
6. Wait for GitHub Pages to publish. The site URL will be shown in the Pages settings, typically `https://ja3297.github.io/white-elephant/`.

There is deliberately no GitHub Actions deployment workflow in this repository.

## Run locally

Open `index.html` in a browser. For service-worker testing, use a local static server (for example, `python -m http.server 8000`) and visit `http://localhost:8000`.

## Game behavior

The default settings preserve the supplied exchange rules, including the previous-ownership restriction, Rule 7's two-steal chain limit, Player #1's final bonus turn, and optional post-game trades. Additional sliders configure steal caps and gift protection.

Game state autosaves in the current browser's local storage. Use Export Game and Import Game to transfer it between browsers/devices. There is no cloud synchronization.
