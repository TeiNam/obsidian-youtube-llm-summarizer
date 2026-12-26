# Development

**English** · [한국어](development.ko.md) · [Back to README](../README.md)

CI uses Node.js 24.

## Build from source

```bash
git clone https://github.com/TeiNam/obsidian-youtube-llm-summarizer.git
cd obsidian-youtube-llm-summarizer

# Install dependencies
npm ci

# Test and build for production
npm test
npm run build
```

Copy `main.js`, `manifest.json`, and `styles.css` into `.obsidian/plugins/youtube-llm-summarizer/` in your vault, then enable the plugin. The AWS SDK and the summary prompts are bundled into `main.js`.

## Commands

```bash
npm run dev   # Watch build
npm run lint  # Obsidian plugin guidelines (eslint-plugin-obsidianmd)
npm test      # Caption, summary, authentication, note, and feed tests
npm run build # Type check + release bundle
```

## Release

Pushing a tag with the same name as `version` in `manifest.json` (for example `1.0.0`) makes GitHub Actions run the lint and tests, build, generate a build provenance attestation, and attach `main.js`, `manifest.json`, and `styles.css` to a draft release.

## Code map

The core implementation lives in `YouTubeCaptionClient.ts` (captions), `AiModelClient.ts` (authentication and model calls), `SummaryEngine.ts` (translation and summary format), and `SummarizerService.ts` (the whole flow through saving the note).
