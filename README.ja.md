<div align="center">

# YouTube LLM Summarizer

**YouTube動画を、好きなAIモデルでObsidianの学習ノートに**

[![CI](https://github.com/TeiNam/obsidian-youtube-llm-summarizer/actions/workflows/ci.yml/badge.svg)](https://github.com/TeiNam/obsidian-youtube-llm-summarizer/actions/workflows/ci.yml)
[![Release](https://img.shields.io/github/v/release/TeiNam/obsidian-youtube-llm-summarizer)](https://github.com/TeiNam/obsidian-youtube-llm-summarizer/releases)
[![License](https://img.shields.io/github/license/TeiNam/obsidian-youtube-llm-summarizer)](LICENSE)

![Obsidian](https://img.shields.io/badge/dynamic/json?url=https%3A%2F%2Fraw.githubusercontent.com%2FTeiNam%2Fobsidian-youtube-llm-summarizer%2Fmain%2Fmanifest.json&query=%24.minAppVersion&suffix=%2B&label=Obsidian&color=7C3AED&logo=obsidian&logoColor=white)
![TypeScript](https://img.shields.io/badge/TypeScript-6.0-3178C6?logo=typescript&logoColor=white)

[![Buy Me A Coffee](https://img.shields.io/badge/Buy%20Me%20A%20Coffee-FFDD00?style=for-the-badge&logo=buy-me-a-coffee&logoColor=black)](https://buymeacoffee.com/teinam)

[Obsidianプラグインページ](https://community.obsidian.md/plugins/youtube-llm-summarizer) · [Quick Start](#quick-start) · [ユーザーガイド（英語）](docs/guide.md) · [プライバシーと費用](#プライバシーネットワーク費用) · [変更履歴](CHANGELOG.md)

[English](README.md) · [한국어](README.ko.md) · **日本語**

<img src="docs/assets/demo.gif" alt="サイドバーに NASA の動画リンクを貼り付けて要約を実行する。完了後にノートを開くと、埋め込み動画、一行要約、詳しい内容がまとまったノートが表示される" width="800">

</div>

YouTubeのリンクを貼り付けると、一行要約、例を含む主な内容、インサイト、用語をまとめたノートがVaultに作られます。
長い動画で学び、あとから検索や復習ができる記録を残したい人のためのプラグインです。
字幕はプラグインが直接読み取るため、別のサーバー、Python、yt-dlp、音声のダウンロードは要りません。

## 特長

- **学習に使えるノートになる。** ニュース、講義、技術、ビジネス、金融、その他からジャンルを判別し、それに合わせて要約します。ノートの先頭には動画が入ります。
- **字幕の言語を問わず、20言語で要約できる。** 字幕が要約言語と違うときは、先に翻訳します。
- **モデルを自分で選べる。** Amazon Bedrock、OpenAI、Claude、Gemini、OpenAI互換サーバーに対応しています。OllamaやLM Studioなどのローカルサーバーなら、字幕はクラウドのAIに送られません。
- **チャンネルの新着を追える。** 新しい動画をチャンネルグループごとに表示します。自動要約をオンにすると、公開から1日ほどでノートができます。ショート動画は対象外です。
- **欠けた内容を黙って保存しない。** 字幕が長すぎるときやモデルの応答が途中で切れたときは、一部だけを保存せずに停止し、理由を知らせます。
- **あとから見つけやすい。** チャンネル、公開日、ジャンルをノートのプロパティに入れるので、検索やDataviewで集められます。

## Quick Start

Obsidian 1.13.0以降（デスクトップまたはモバイル）が必要です。AIプロバイダーのAPIキー、Bedrock用のAWS認証情報、ローカルのモデルサーバーのいずれかも用意してください。

1. Obsidianで**設定 → コミュニティプラグイン → 閲覧**を開き、**YouTube LLM Summarizer**を検索して**インストール**し、**有効化**します。
2. **設定 → YouTube LLM Summarizer**で**AIプロバイダー**を選び、キーを入力して**モデルID**を確認します。**モデルを読み込む**を押すと、そのキーで使えるモデルが表示されます。
3. **要約言語**を設定します。初期値は韓国語です。
4. **接続テスト**の横にある**テスト**を押します。トークンを少し使います。
5. 左のリボンのYouTubeアイコンを押し、動画のリンクを貼り付けて**要約**を押します。

終わると**要約が完了しました**と**ノートを開く**リンクが表示されます。ノートは`YouTube Summaries`フォルダーにあります。

<details>
<summary>最新リリースから手動でインストールする</summary>

Vaultのフォルダーで実行し、Obsidianを再起動してから**設定 → コミュニティプラグイン**で有効にします。

```bash
mkdir -p .obsidian/plugins/youtube-llm-summarizer
cd .obsidian/plugins/youtube-llm-summarizer
curl -fL --remote-name-all "https://github.com/TeiNam/obsidian-youtube-llm-summarizer/releases/latest/download/{main.js,manifest.json,styles.css}"
```

ソースからビルドする方法は[開発ガイド（英語）](docs/development.md)にあります。

</details>

## 仕組み

<img src="docs/assets/workflow.ja.svg" alt="リンクまたはフィードから動画を選ぶと、プラグインがYouTubeから字幕を取得する。字幕がないときは自分で貼り付ける。要約言語と違えばAIプロバイダーが翻訳し、長い字幕は分割して翻訳する。続けてAIプロバイダーがジャンルに合わせて要約し、結果が完成したときだけプラグインがノートに保存する。" width="800">

貼り付けた字幕は言語がわからないため、必ず翻訳を通ります。自動要約は、オンにしたチャンネルを1日1回確認して同じ流れで処理し、字幕がまだなければ翌日にもう一度試します。

## ノートの例

プラグインが作る実際のノート形式に、架空の内容を入れたものです。

```markdown
---
tags:
  - youtube-summary
date: 2026-12-26
url: https://www.youtube.com/watch?v=VIDEO_ID
channel: "スタディラボ"
published: 2026-12-20
genre: LECTURE
---

# 間隔反復学習のしくみ

![](https://www.youtube.com/watch?v=VIDEO_ID)

---

## 要約

🏷️ ジャンル: LECTURE

📌 一行要約
忘れる直前に復習すると、記憶はだんだん長持ちする。

📋 主な内容
### 間隔が大切な理由
- 記憶は学んだ直後に最も速く薄れるため、最初の復習は翌日に行う。
- 思い出せるたびに、間隔を1日、3日、7日と延ばす。

🔑 キーワードと用語
- **忘却曲線**：復習しないときに記憶が薄れる速さ

❓ さらに調べたいトピック
- フラッシュカードアプリは次の間隔をどう決めるのか？

## 重要なインサイト

- 読み返すより思い出すほうが効果的だ。何を覚えていないかがわかるからだ。
```

## AIプロバイダー

| プロバイダー | 必要なもの |
|---|---|
| Amazon Bedrock | AWSリージョン、モデルまたは推論プロファイルのID、Bedrock APIキーかAWSプロファイル（デスクトップのみ） |
| OpenAIまたはOpenAI互換サーバー | ベースURL、モデルID、APIキー。`localhost`のサーバーならキーは省略可 |
| Anthropic Claude | モデルIDとAPIキー |
| Google Gemini | モデルIDとAPIキー |

Ollamaを使うときは**OpenAI / OpenAI-compatible**を選び、ベースURLに`http://localhost:11434/v1`を入力します。AWS SSOやIAM Roles Anywhereを含むプロバイダー別の設定は[ユーザーガイド（英語）](docs/guide.md#model-settings)にあります。

## プライバシー・ネットワーク・費用

- **アカウントと料金。** プラグインは無料です。AIプロバイダーには別途アカウントが必要で、使用量に応じて料金がかかる場合があります。字幕を翻訳すると、その分トークンを使います。登録チャンネルフィードにはYouTube Data APIキーが必要ですが、リンクの要約には要りません。
- **送信するもの。** YouTubeに動画ページと字幕をリクエストし、字幕（タイトルがファイル名に収まらないときはタイトルも）を選択したAIプロバイダーに送ります。送信先はAmazon Bedrock、OpenAIまたは指定した互換サーバー、Anthropic、Google Geminiです。フィードはYouTube Data APIを使います。AWSプロファイルを使うと、AWSのサインインサービスにも接続することがあります。
- **送信するとき。** 要約の開始、フィードの表示や更新、チャンネルの追加、モデルの読み込み、接続テストのときだけです。例外は自動要約です。初期値はオフで、オンにするとObsidianを開いている間に1日1回チャンネルを確認し、毎回の確認なしでAIプロバイダーを使います。
- **動画の埋め込み。** ノートには動画が埋め込まれるため、ノートを表示するとYouTubeプレーヤーが読み込まれます。
- **APIキー。** プラグインのデータファイルではなく、デバイスごとのObsidianのシークレットストレージに保存します。
- **クリップボード。** **選択範囲・現在のノート・クリップボードのYouTubeリンクを要約**コマンドを実行し、選択範囲にも現在のノートにもリンクがないときだけ読み取ります。使うのはYouTubeのリンクだけです。
- **Vaultの外のファイル。** AWSプロファイルを設定した場合に限り、AWS SDKが`~/.aws/config`、`~/.aws/credentials`、SSOキャッシュを読み取り、プロファイルに`credential_process`があればそのコマンドを実行します。
- **トラッキングなし。** テレメトリも広告もありません。設定画面の支援リンクは、押したときだけ開きます。

> [!NOTE]
> 字幕の取得はYouTubeの公開プレーヤー応答に依存しているため、YouTube側の変更やリクエスト制限で使えなくなることがあります。そのときは字幕を直接貼り付けてください。

## ドキュメント

- [ユーザーガイド（英語）](docs/guide.md)：フィード、自動要約、まとめて要約、すべての設定、以前のバージョンからの移行
- [開発ガイド（英語）](docs/development.md)：ビルド、テスト、リリース
- [変更履歴（英語・韓国語）](CHANGELOG.md)

ガイドは英語と韓国語のみです。プラグインのUIは英語、韓国語、日本語に対応しています。

## コントリビュート

バグ報告やアイデアは[Issues](https://github.com/TeiNam/obsidian-youtube-llm-summarizer/issues)へお願いします。プルリクエストの前に`npm run lint`、`npm test`、`npm run build`を実行してください。

## ライセンス

[MIT](LICENSE)
