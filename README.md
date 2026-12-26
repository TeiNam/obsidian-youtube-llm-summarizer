<div align="center">

# YouTube LLM Summarizer

**Turn YouTube videos into study notes in Obsidian, with the AI model you choose**

[![CI](https://github.com/TeiNam/obsidian-youtube-llm-summarizer/actions/workflows/ci.yml/badge.svg)](https://github.com/TeiNam/obsidian-youtube-llm-summarizer/actions/workflows/ci.yml)
[![Release](https://img.shields.io/github/v/release/TeiNam/obsidian-youtube-llm-summarizer)](https://github.com/TeiNam/obsidian-youtube-llm-summarizer/releases)
[![License](https://img.shields.io/github/license/TeiNam/obsidian-youtube-llm-summarizer)](LICENSE)

![Obsidian](https://img.shields.io/badge/dynamic/json?url=https%3A%2F%2Fraw.githubusercontent.com%2FTeiNam%2Fobsidian-youtube-llm-summarizer%2Fmain%2Fmanifest.json&query=%24.minAppVersion&suffix=%2B&label=Obsidian&color=7C3AED&logo=obsidian&logoColor=white)
![TypeScript](https://img.shields.io/badge/TypeScript-6.0-3178C6?logo=typescript&logoColor=white)

[![Buy Me A Coffee](https://img.shields.io/badge/Buy%20Me%20A%20Coffee-FFDD00?style=for-the-badge&logo=buy-me-a-coffee&logoColor=black)](https://buymeacoffee.com/teinam)

[Obsidian plugin page](https://community.obsidian.md/plugins/youtube-llm-summarizer) · [Quick Start](#quick-start) · [User guide](docs/guide.md) · [Privacy and cost](#privacy-network-and-cost) · [Changelog](CHANGELOG.md)

**English** · [한국어](README.ko.md) · [日本語](README.ja.md)

<img src="docs/assets/demo.gif" alt="A NASA video link is pasted into the sidebar and Summarize is clicked. When the summary is complete, Open note shows a note with the embedded video, a one-line summary, and detailed sections" width="800">

</div>

Paste a YouTube link and get a structured note in your vault: a one-line summary, the details with their examples, key insights, and terms.
It is for people who learn from long videos and want something they can search and review later.
The plugin reads the captions itself, so there is no extra server, Python, yt-dlp, or audio download to set up.

## Why you might like it

- **Notes you can study from.** The summary adapts to the genre (news, lecture, tech, business, finance, or other), and the video sits at the top of the note.
- **Any caption language, 20 summary languages.** If the captions are not in your summary language, they are translated first.
- **Your choice of model.** Use Amazon Bedrock, OpenAI, Claude, Gemini, or an OpenAI-compatible server. With a local one such as Ollama or LM Studio, the captions are not sent to a cloud AI.
- **Keep up with channels.** Browse new videos by channel group, or turn on auto summarize and get a note about a day after upload. Shorts are left out.
- **No silent gaps.** If the captions are too long or the model's answer is cut off, the plugin stops and tells you instead of saving a partial note.
- **Easy to find again.** Channel, upload date, and genre go into the note's properties for search or Dataview.

## Quick Start

You need Obsidian 1.13.0 or later (desktop or mobile) and an API key for an AI provider, AWS credentials for Bedrock, or a local model server.

1. In Obsidian, open **Settings → Community plugins → Browse**, search for **YouTube LLM Summarizer**, then select **Install** and **Enable**.
2. Open **Settings → YouTube LLM Summarizer**. Choose an **AI provider**, enter its key, and check the **Model ID** (**Load models** lists what your key can use).
3. Set **Summary language**. The default is Korean.
4. Next to **Connection test**, select **Test**. It uses a few tokens.
5. Select the YouTube icon in the left ribbon, paste a video link, and select **Summarize**.

When it finishes, you see **Summary complete** and an **Open note** link. The note is in the `YouTube Summaries` folder.

<details>
<summary>Install manually from the latest release</summary>

Run this in your vault folder, then restart Obsidian and enable the plugin under **Settings → Community plugins**.

```bash
mkdir -p .obsidian/plugins/youtube-llm-summarizer
cd .obsidian/plugins/youtube-llm-summarizer
curl -fL --remote-name-all "https://github.com/TeiNam/obsidian-youtube-llm-summarizer/releases/latest/download/{main.js,manifest.json,styles.css}"
```

To build from source, see [Development](docs/development.md).

</details>

## How it works

<img src="docs/assets/workflow.en.svg" alt="You pick a video by link or from the feed. The plugin gets its captions from YouTube; if there are none, you paste a transcript. If the text is not in your summary language, the AI provider translates it, in chunks if it is long. The AI provider then summarizes it to fit the genre, and the plugin saves the note only if the result is complete." width="800">

A pasted transcript has no language information, so it always goes through translation. Auto summarize follows the same path once a day for the channels you turn it on for; if a video has no captions yet, it tries again the next day.

## What a note looks like

The plugin's own note format, filled with made-up content:

```markdown
---
tags:
  - youtube-summary
date: 2026-12-26
url: https://www.youtube.com/watch?v=VIDEO_ID
channel: "Study Lab"
published: 2026-12-20
genre: LECTURE
---

# How spaced repetition works

![](https://www.youtube.com/watch?v=VIDEO_ID)

---

## Summary

🏷️ Genre: LECTURE

📌 One-line summary
Reviewing just before you forget makes each review last longer.

📋 Details
### Why intervals matter
- Memory fades fastest right after learning, so the first review comes the next day.
- Each successful recall allows a longer gap: 1, 3, then 7 days.

🔑 Keywords & terms
- **Forgetting curve**: how quickly memory fades without review

❓ Further exploration
- How do flashcard apps choose the next interval?

## Key insights

- Recall practice beats rereading because it shows what you do not know.
```

## AI providers

| Provider | What you need |
|---|---|
| Amazon Bedrock | AWS region, model or inference profile ID, and a Bedrock API key or an AWS profile (desktop only) |
| OpenAI or OpenAI-compatible | Base URL, model ID, and API key. The key is optional for a server on `localhost` |
| Anthropic Claude | Model ID and API key |
| Google Gemini | Model ID and API key |

For Ollama, choose **OpenAI / OpenAI-compatible** and set the base URL to `http://localhost:11434/v1`. The [user guide](docs/guide.md#model-settings) covers each provider, including AWS SSO and IAM Roles Anywhere.

## Privacy, network, and cost

- **Accounts and fees.** The plugin is free. The AI provider needs its own account and may charge for usage; translating captions uses extra tokens. The subscription feed needs a YouTube Data API key, while summarizing a link does not.
- **What is sent.** The plugin requests the video page and captions from YouTube, and sends the captions (plus the title when it is too long for a file name) to the AI provider you select: Amazon Bedrock, OpenAI or the compatible server you set, Anthropic, or Google Gemini. The feed uses the YouTube Data API. An AWS profile may also contact AWS sign-in services.
- **When it is sent.** Only when you start a summary, open or refresh the feed, add a channel, load models, or test the connection. The exception is auto summarize, which is off by default: it checks its channels once a day while Obsidian is open and uses your AI provider without asking each time.
- **Embedded video.** Each note embeds its video, so viewing the note loads the YouTube player.
- **API keys.** Keys are kept in Obsidian's secret storage on each device, not in the plugin's data file.
- **Clipboard.** It is read only when you run the **Summarize YouTube link in selection, note, or clipboard** command and neither the selection nor the current note has a link. Only the YouTube link is used.
- **Files outside the vault.** Only if you set an AWS profile, the AWS SDK reads `~/.aws/config`, `~/.aws/credentials`, and the SSO cache, and runs the profile's `credential_process` command if it has one.
- **No tracking.** There is no telemetry and there are no ads. The settings page has a sponsor link that opens only when you select it.

> [!NOTE]
> Caption collection relies on YouTube's public player response, so it can break when YouTube changes it or limits requests. You can paste a transcript instead.

## Documentation

- [User guide](docs/guide.md): feed, auto summarize, bulk summaries, every setting, and moving from earlier versions
- [Development](docs/development.md): build, test, and release
- [Changelog](CHANGELOG.md)

The guides are in English and Korean. The plugin's UI is available in English, Korean, and Japanese.

## Contributing

Report bugs and ideas in [Issues](https://github.com/TeiNam/obsidian-youtube-llm-summarizer/issues). Before a pull request, run `npm run lint`, `npm test`, and `npm run build`.

## License

[MIT](LICENSE)
