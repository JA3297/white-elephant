# White Elephant Game Manager

A responsive, browser-based White Elephant game manager with a rules engine based on the rules supplied for the exchange.

## Features

- Player and gift setup with listed or randomized order
- Guided turns, gift openings, steals, and forced chain responses
- Previous-ownership enforcement and detailed gift/player ledgers
- Nine configurable sliders for per-gift, per-player, per-turn, chain, protection, hold, and bonus-turn limits
- Rule switches for ownership restrictions, chain enforcement, Player #1's bonus, trades, repeated gift steals, and repeat victims
- Undo, browser autosave, and game export/import
- Installable progressive web app with offline caching
- Automated rules-engine tests

## Website

After the GitHub Pages workflow completes successfully:

https://ja3297.github.io/white-elephant/

The workflow reconstructs the source package, runs the test suite, and deploys the static site.

## Source package

The complete source tree is stored as sequential Base64 segments in `archive/part-*.b64`. Reconstruct it locally with:

```bash
cat archive/part-*.b64 | base64 --decode > white-elephant.tar.gz
mkdir white-elephant-source
tar -xzf white-elephant.tar.gz -C white-elephant-source
```

The extracted project includes the standalone app, game engine, styling, PWA assets, documentation, and tests.

## Local development

Use Node.js 22 or later. From the extracted source directory:

```bash
npm test
```

Then serve the directory with any static HTTP server and open `index.html`. The service worker and installable-app features require localhost or HTTPS.

## Game data and synchronization

Game state is saved in the current browser. Use Export / Import to transfer a saved game between devices. Live multi-device synchronization is not included.
