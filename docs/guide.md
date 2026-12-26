# User guide

**English** · [한국어](guide.ko.md) · [Back to README](../README.md)

Detailed usage and settings for YouTube LLM Summarizer. For installation and the first run, see the [README](../README.md#quick-start). For what leaves your computer, see [Privacy, network, and cost](../README.md#privacy-network-and-cost).

API key authentication works on desktop and mobile. **AWS profile and SSO authentication require the Obsidian desktop runtime with Node.js 20 or later.** If your runtime is older, update Obsidian with the latest installer.

## Usage

Click the YouTube icon in the left ribbon, or run **Open sidebar** from the command palette, to open the sidebar. You can also switch tabs with Enter, Space, and the left and right arrow keys.

The command palette also has:

- **Summarize YouTube link in selection, note, or clipboard**: summarizes the first YouTube video link it finds, looking at the selected text first, then the current note, then the clipboard. The summary runs in the URL summary tab with its progress shown, as if you had pasted the link and clicked **Summarize**.
- **Check auto summarize channels now**: checks the channels that have auto summarize on right away, without waiting for the daily check. It runs even when **Run auto summarize on this device** is off, because you asked for it.

### URL summary tab

- **Single summary**: Paste a YouTube link and press Enter or click **Summarize**. The view shows each stage (extracting captions → translating → summarizing → creating the note), and when it finishes, the **Open note** link opens the new note.
- **Script / transcript**: Paste a transcript to summarize it directly. This section opens automatically when the captions cannot be fetched from YouTube.
- **Bulk summarize (multiple links)**: Enter one link per line and they are summarized in order. While it runs you can **Stop after current video**, and when it ends you see the reason for each failed link. Failed or unprocessed links and lines that are not YouTube links stay in the input.
- **Status panel**: Below the tab you see the AI provider and model used for summaries, the subscription feed status (Ready / YouTube Data API key required / No channels added), the number of groups, the number of channels, and the channel list (ordered by group, then by the order added; ungrouped channels last). If any channel has auto summarize on, the panel also shows whether auto summarize runs on this device, the last and next check, and how many videos were waiting at the last check (less than a day since upload, or captions not ready yet). If the current settings cannot run a summary, the reason is shown here too. The panel refreshes whenever settings are saved.

### Subscription feed tab

Add a YouTube Data API key and channels in settings to see each channel's latest videos, organized by group. Click a video title to open it on YouTube, or click **Summarize** to summarize it with the progress stage shown on the item. Summarized videos are marked as complete, and clicking the marker opens the summary note, including one created on another device. The marks update while the feed is open, when auto summarize finishes or a summary note syncs from another device. If the channels cannot be loaded, the reason (such as an invalid API key) is shown. Shorts are not listed; only regular videos count toward the per-channel number.

### Auto summarize

Each channel has its own section in settings, headed by the channel name, with its group, save folder, and summary language. Turn on **Auto summarize** there to have its new videos summarized into notes without clicking anything.

- **Which videos**: regular videos (no Shorts) uploaded after you turned the toggle on, and not summarized yet. Videos that were already up when you turned it on are left alone.
- **When**: once at least one day has passed since upload. The wait gives YouTube time to generate automatic captions.
- **How often**: the plugin checks the channels once a day, while Obsidian is open. Restarting Obsidian does not trigger another check on the same day. Because of the daily check, a note can appear up to about two days after upload. The first check waits five minutes after Obsidian starts, so notes made on other devices have time to sync.
- **Captions still missing**: this is not treated as a failure. The video is tried again at the next daily check, with no notice. Network errors and blocked caption requests are retried the same way.
- **Giving up**: if a video still cannot be summarized seven days after upload (for example a members-only video), you get one notice and it is not tried again. If the captions are longer than the maximum input characters (for example a long live stream replay), or the AI provider fails after the request was sent, the plugin gives up at once, because trying again gives the same result or costs money again. A video the plugin gave up on stays that way after Obsidian restarts. Summarize it from the feed to try again by hand.
- **Where**: notes go to the channel's save folder, or the subscription save folder if none is set. A notice appears for each note created.
- **Several devices**: a video counts as summarized when its summary note is in the vault (frontmatter tag `youtube-summary` and the video `url`), so a video summarized on one device, automatically or by hand, is not summarized again on another once the note has synced. If your sync also carries the plugin's `data.json`, the plugin re-reads it when it changes and merges the summarized marks. Two devices that check before the note has synced can still both summarize the same video, so turn on **Run auto summarize on this device** (subscription settings) on only one of them. That switch is saved separately on each device and is not synced.
- **Limit**: only the latest videos in the feed (the per-channel number, 1–10) are considered, so a channel that uploads more than that within a day can have videos skipped.

Auto summarize sends captions to your AI provider and uses its paid quota without asking each time. Each daily check also uses two YouTube Data API quota units per channel.

## Notes it creates

- The file name is `YY-MM-DD Video title.md`, using the upload date (today's date if the upload date is unknown).
- A title too long for a file name gets a shorter file name written by the model; the note heading keeps the full title.
- The video is embedded at the top of the note.
- The YAML frontmatter has the `youtube-summary` tag, summary date, `url`, `channel`, `published` (upload date), and `genre`, so you can collect notes by channel or genre with search or Dataview.
- The body has a one-line summary, details, keywords, topics for further exploration, and key insights.

## Model settings

Choose the AI provider and model ID under Settings → YouTube LLM Summarizer. Credentials and model IDs are stored separately for each provider. The API key of the old summary server cannot be used as an AI provider key.

| Provider | Required settings | How it is called |
|------|------|------|
| Amazon Bedrock | AWS region, model or inference profile ID/ARN, and at least one of an AWS profile name or a Bedrock API key | AWS SDK credentials + SigV4 when a profile is set; Converse + Bearer authentication when there is no profile or its credentials cannot be loaded |
| OpenAI / OpenAI-compatible | Base URL, model ID, API key | Chat Completions |
| Anthropic Claude | Model ID, Anthropic API key | Messages |
| Google Gemini | Model ID, Gemini API key | generateContent |

You can type a model ID directly. The default Bedrock example is `us-east-1` / `us.anthropic.claude-sonnet-4-6`; set a region and a model or inference profile that your account can access.

**Load models** fetches the list for the current provider. For Bedrock it keeps only the latest version of each Claude family (haiku, opus, sonnet), or the whole list if your account has no Claude models, and saves the list in settings. The saved list is used until you load it again, and is shown as a dropdown. Use **Enter manually...** in the dropdown for a model or inference profile ARN that is not in the list. Listing requires permission to list either inference profiles or foundation models.

**Connection test** sends a short request with the current settings to check authentication and the model. For Bedrock it tells you whether the AWS profile, the Bearer token, or the Bearer token after a profile failure was used. It consumes a few tokens.

### Bedrock authentication order

1. On desktop, if **AWS profile** is set, the plugin calls Bedrock with that profile first.
2. If the profile is empty, the app is running on mobile, or the profile's credentials cannot be loaded, it calls Bedrock with the **Bedrock Bearer token**.
3. If credentials were obtained but the call fails with a permission or model error, it does not fall back to the Bearer token and shows the error.

When the plugin falls back to the Bearer token it shows a notice, and it does not retry the profile again within the same summary.

### Bedrock Bearer token

Enter the API key issued in the Bedrock console in **Bedrock Bearer token**. The `Bearer` prefix is optional. This field is not for an IAM access key ID or an SSO login token.

### AWS profile (IAM Roles Anywhere, SSO)

For IAM Roles Anywhere, create a profile in `~/.aws/config` that sets `credential_process` to `aws_signing_helper`, and enter its name. The helper and certificate paths must be absolute paths on this computer.

For SSO, configure a profile with the AWS CLI and sign in.

```bash
# Skip the configure step if the profile already exists
aws configure sso --profile my-bedrock
aws sso login --profile my-bedrock
```

Enter `my-bedrock` in the plugin's **AWS profile** field. The SDK reads credentials from `~/.aws/config` and the SSO cache. Existing shared AWS profiles also work. When the session expires, renew it with the same login command.

Calls made with a profile are pinned to SigV4, so an `AWS_BEARER_TOKEN_BEDROCK` environment variable left in your environment cannot take the place of the profile you entered.

### OpenAI-compatible servers and local models

Enter the base URL including `/v1`.

| Server | Example base URL | Model ID / API key |
|------|------|------|
| OpenAI | `https://api.openai.com/v1` | An available model ID / OpenAI API key |
| Ollama | `http://localhost:11434/v1` | The name of an installed model / key optional |
| LM Studio | `http://localhost:1234/v1` | A model ID served by the server / key optional |
| Other compatible servers | The provider's HTTPS base URL | That provider's model ID / API key |

HTTP is allowed only for `localhost`, `127.0.0.1`, and `[::1]`. Any other address requires HTTPS and an API key. Changing the base URL sends the current OpenAI-compatible key to the new address, so check the address and the key together.

### Key storage

API keys are kept in Obsidian's secret storage, not in the plugin's `data.json`. You paste a key into its field in settings, the plugin writes it to secret storage under its own name (for example `youtube-llm-summarizer-openai-key`), and `data.json` stores only that name. The eye icon only hides the value on screen. Secret storage is local to each device, so enter the keys again on another device. If you use only an AWS profile, the plugin settings store just the profile name, and AWS credentials are read from the existing AWS cache.

Keys that an earlier build saved in `data.json` as plain text are moved to secret storage the first time the plugin loads, and removed from the file.

## Captions and summary flow

1. The plugin reads the title, upload date, and caption tracks from the YouTube page.
2. It checks manual and automatic captions in the target language first. If usable captions exist, translation is skipped.
3. If target-language captions are missing or incomplete, it looks for a substitute among the default, automatic, and remaining tracks and translates it. Long input is translated in chunks and then joined.
4. The genre-aware summary prompt is applied once to the same-language captions or to the full translation.
5. Only results that complete normally are saved as notes.

Languages that differ only by region, such as `ko` and `ko-KR`, are treated as the same, while Simplified and Traditional Chinese are kept distinct. A pasted transcript has no language information, so it goes through the translation step.

The translation and summary prompts live in `src/prompts/` and are bundled into `main.js`. They detect the genre, follow study-note instructions, and produce six sections such as `===GENRE===` that the plugin parses into the note. Summaries in languages other than Korean keep the same structure with an added output-language instruction. The note's fixed section headings follow the summary language for Korean, Japanese, Simplified Chinese, and Traditional Chinese, and are English for every other language.

When automatic captions appear varies by video, and there is no guarantee they are generated within a day. If captions are missing or incomplete, the plugin does not fall back to speech recognition; it tells you to retry or paste a transcript. You can also use **Script / transcript** when YouTube throttles requests or requires login or age verification. If the video information cannot be fetched in that case, the video ID is used as the title.

Caption collection depends on YouTube's public player response, so it can be affected by changes on YouTube's side or by request limits.

## Other settings

The UI is available in English, Korean, and Japanese. You can find these settings from Obsidian's settings search.

| Setting | Description |
|------|------|
| Maximum input characters | Default 200,000. If the captions or translation exceed it, the run stops; text is never silently cut |
| Maximum output tokens per call | Default 65,536. Adjust within the output limit your model supports |
| Summary language | Default Korean. Set independently of the UI language. Sets the language of the note body and, for Korean, Japanese, and Chinese, its section headings (English otherwise) |
| YouTube Data API key | For adding channels and the latest-video feed. Not needed to summarize a URL directly |
| Save folder / Subscription save folder | Where regular and feed summaries are saved |
| Channel save folder / Group | Per-channel save location and feed group |
| Channel summary language | Default follows the summary language. Summarizes this channel's videos, from the feed or by auto summarize, in the language you pick |
| Videos per channel | The latest 1–10 videos, not counting Shorts |
| Auto summarize (per channel) | Off by default. Summarizes the channel's new videos one day after upload; checked once a day |
| Run auto summarize on this device | On by default. Saved on each device and not synced. If several devices share the vault, keep it on for only one |

The input character count is not a token count, so set it to fit your model's context window. If a translation or summary response is cut off by the output limit, no note is saved. Each model request waits up to 3 minutes; Obsidian's `requestUrl` has no network cancellation API, so the provider may still finish processing after a timeout.

## Migrating from earlier versions

Existing channels, folders, groups, and summarized-video records are kept. The old server key is also preserved in case you go back to an earlier version, but it is never sent on the new summary path. After updating, set the AI provider's credentials and model.

If you installed the plugin under the previous ID (`obsidian-youtube-summarizer`), move that folder's `data.json` into `.obsidian/plugins/youtube-llm-summarizer/` to keep your settings.
