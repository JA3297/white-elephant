# White Elephant Game Manager

A responsive, browser-based White Elephant gift exchange manager with configurable house rules.

## Features

- Player and gift setup, randomized or manual turn order
- Enforced ownership history and steal eligibility
- Configurable steal limits, chain limits, freezes, protection windows, and bonus-turn rules
- Player and gift ledgers, activity history, and undo
- Save, export, and import game sessions
- Installable progressive web app with offline support
- Automated rules-engine tests

## Source

The complete standalone application source, tests, assets, and project documentation are included in [white-elephant-project.zip](./white-elephant-project.zip).

## Website deployment

GitHub Actions extracts the source archive, runs the rules-engine tests, and deploys the static site to GitHub Pages whenever changes are pushed to `main`.

After the first successful deployment, enable GitHub Pages with **Deploy from a branch / GitHub Actions** if GitHub prompts for a Pages source. The expected URL is:

https://ja3297.github.io/white-elephant/

## Local development

1. Extract `white-elephant-project.zip`.
2. Open the extracted `white-elephant/index.html` in a local static server.
3. Run `npm test` inside the extracted project directory (Node.js 22 or later).

Game data is stored in the browser by default. Use the built-in export/import feature to move a game between devices; live multi-device synchronization is not included.
