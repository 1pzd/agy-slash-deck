# Contributing to SlashDeck (`agy-slash-deck`)

Thank you for helping make **SlashDeck** better!

## Getting Started

1. Fork and clone the repository:
   ```bash
   git clone https://github.com/1pzd/agy-slash-deck.git
   cd agy-slash-deck
   ```
2. Run checks and unit tests (Node.js `>= 20`, zero npm install required):
   ```bash
   npm run check
   npm test
   ```
3. Install your local copy to test inside Antigravity:
   ```bash
   npm run install:local
   ```

## Guidelines

- Keep **zero external npm dependencies** so anyone can clone or unpack and run immediately.
- Add or update unit tests under `test/` for any new catalog, preferences, packaging, or protocol behavior.
- If adding UI strings, update all 5 languages (`zh-CN`, `zh-TW`, `en`, `ja`, `ko`) in `sidecars/deck/ui-locales.js`.
