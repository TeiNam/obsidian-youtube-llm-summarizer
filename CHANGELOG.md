# Changelog

Notable changes to this plugin. Versions match the release tags.

## Unreleased

### Changed

- A video title too long for a file name is no longer cut off mid-word. The model writes a shorter title for the file name, and the note heading keeps the full title. If the model does not return one, the title is cut at a word boundary and ends with "…".
- 파일명에 다 들어가지 않는 긴 영상 제목을 단어 중간에서 자르지 않습니다. 모델이 파일명용 짧은 제목을 만들고, 노트 첫 제목에는 전체 제목을 그대로 둡니다. 모델이 짧은 제목을 주지 않으면 단어 경계에서 자르고 끝에 "…"를 붙입니다.

## 1.4.0

### Added

- A **Run auto summarize on this device** switch in the subscription settings. It is saved on each device and not synced, so when several devices share a vault you can let only one of them run auto summarize.
- 구독 설정에 **이 기기에서 자동 요약 실행** 스위치를 추가했습니다. 기기마다 따로 저장되며 동기화되지 않아, 여러 기기에서 같은 볼트를 쓸 때 한 기기에서만 자동 요약을 돌릴 수 있습니다.
- The status panel of the URL summary tab shows auto summarize: whether it runs on this device, the last and next check, and how many videos were waiting at the last check.
- URL 요약 탭 현황 패널에 자동 요약 현황을 보여줍니다. 이 기기에서 실행하는지, 마지막 점검과 다음 점검 시각, 지난 점검 때 대기 중이던 영상 수입니다.
- New summary notes have `channel`, `published` (upload date), and `genre` in their frontmatter, so you can collect notes by channel or genre with search or Dataview. Existing notes are not changed.
- 새 요약 노트의 프론트매터에 `channel`(채널명), `published`(업로드 날짜), `genre`(장르)를 넣습니다. 검색이나 Dataview로 채널별·장르별로 모아 볼 수 있습니다. 이미 만든 노트는 바꾸지 않습니다.
- Two commands: **Summarize YouTube link in selection, note, or clipboard** summarizes the first YouTube video link in the selection, the current note, or the clipboard, in that order. **Check auto summarize channels now** checks the auto summarize channels without waiting for the daily check.
- 명령 두 개를 추가했습니다. **선택 영역·현재 노트·클립보드의 유튜브 링크 요약**은 선택 영역, 현재 노트, 클립보드 순으로 찾아 처음 나온 유튜브 영상 링크를 요약합니다. **자동 요약 채널 지금 점검**은 하루 한 번의 점검을 기다리지 않고 자동 요약 채널을 바로 점검합니다.
- Per-channel summary language. A channel set to a language other than the default is summarized in that language, from the feed or by auto summarize.
- 채널별 요약 언어를 추가했습니다. 기본값이 아닌 언어를 고른 채널은 피드에서든 자동 요약으로든 그 언어로 요약합니다.

### Changed

- Auto summarize waits five minutes after Obsidian starts before its first check, so summary notes made on other devices have time to sync first.
- 자동 요약은 Obsidian을 켠 뒤 5분 기다렸다가 첫 점검을 합니다. 다른 기기에서 만든 요약 노트가 먼저 동기화될 시간을 둡니다.
- The open subscription feed updates its summarized marks when auto summarize finishes or a summary note syncs from another device. Pressing **Summarize** on a video that was summarized in the meantime no longer creates a second note. The completed marker opens the summary note even when it was created on another device or before Obsidian restarted.
- 열어 둔 구독 피드도 자동 요약이 끝나거나 다른 기기의 요약 노트가 동기화되면 완료 표시가 바로 바뀝니다. 그사이 요약된 영상의 **요약하기**를 눌러도 노트를 하나 더 만들지 않습니다. 완료 표시는 다른 기기에서 만들었거나 Obsidian을 다시 켜기 전에 만든 요약 노트도 엽니다.
- Auto summarize no longer retries a failing video forever without telling you. A video that still cannot be summarized seven days after upload (for example a members-only video) gets one notice and is not tried again. Captions longer than the maximum input characters (for example a long live stream replay) and AI provider errors make it give up at once. Given-up videos are saved, so they are not retried after Obsidian restarts, and they are merged across devices like the summarized marks.
- 자동 요약이 실패하는 영상을 알리지 않고 끝없이 다시 시도하지 않습니다. 업로드 후 7일이 지나도 요약하지 못한 영상(회원 전용 영상 등)은 알림을 한 번 띄우고 더 시도하지 않습니다. 자막이 최대 입력 글자 수를 넘거나(긴 라이브 다시보기 등) AI 제공자 오류가 나면 바로 포기합니다. 포기한 영상은 저장되어 Obsidian을 다시 켜도 다시 시도하지 않으며, 요약 완료 표시처럼 기기 사이에 합쳐집니다.

### Fixed

- The feed no longer reads every note in the vault each time it checks a video, which made the feed slow in large vaults in 1.3.0. Summary notes are indexed once at startup and the index is updated as notes change.
- 1.3.0에서는 피드가 영상마다 볼트의 모든 노트를 다시 읽어 노트가 많으면 느렸습니다. 이제 시작할 때 요약 노트를 한 번 색인하고, 노트가 바뀔 때마다 색인만 고칩니다.

## 1.3.0

### Changed

- A video whose summary note is already in the vault counts as summarized, so a video summarized on another device is marked complete in the feed and skipped by auto summarize once the note has synced. When a sync service changes the plugin's `data.json`, the plugin re-reads it and merges the summarized marks instead of overwriting them.
- 볼트에 요약 노트가 이미 있는 영상은 요약한 것으로 봅니다. 다른 기기에서 요약한 영상은 노트가 동기화되면 피드에 완료로 표시되고 자동 요약에서도 건너뜁니다. 동기화로 플러그인의 `data.json`이 바뀌면 덮어쓰지 않고 다시 읽어 요약 완료 표시를 합칩니다.
- Settings show each channel in its own section headed by the channel name, with a separate remove button, instead of one long list.
- 설정에서 채널을 한 줄로 이어 붙이지 않고, 채널마다 채널명을 제목으로 한 구역으로 나누고 삭제 버튼을 따로 두었습니다.

## 1.2.0

### Added

- Per-channel auto summarize. With the toggle on, regular videos uploaded after you enabled it are summarized into notes once a day has passed since upload (time for YouTube to generate captions). Channels are checked once a day while Obsidian is open; a video whose captions are still missing is tried again the next day without a failure notice.
- 채널별 자동 요약을 추가했습니다. 토글을 켜면 그 뒤에 올라온 일반 영상을 업로드 후 하루(자막이 만들어질 시간)가 지난 뒤 요약해 노트로 만듭니다. Obsidian이 열려 있는 동안 하루에 한 번 점검하며, 자막이 아직 없는 영상은 실패 알림 없이 다음 날 다시 시도합니다.

### Changed

- The subscription feed no longer lists Shorts. The per-channel video count now counts regular videos only. Each feed refresh uses two YouTube Data API quota units per channel instead of one.
- 구독 피드에 쇼츠가 나오지 않습니다. 채널당 영상 수는 일반 영상만 셉니다. 피드를 새로 고칠 때 채널당 YouTube Data API 할당량을 1단위가 아니라 2단위 씁니다.

- The channel list in the status panel of the URL summary tab is ordered by group, then by the order channels were added, with ungrouped channels last. This matches the subscription feed tab.
- URL 요약 탭 현황 패널의 채널 목록을 그룹순, 그룹 안에서는 등록순으로 정렬하고 그룹 없는 채널은 맨 뒤에 둡니다. 구독 피드 탭과 같은 순서입니다.

## 1.1.0

### Added

- Japanese UI language. Pick 日本語 under Settings → Language; a first run on a Japanese-language Obsidian selects it automatically.
- UI 언어에 일본어를 추가했습니다. 설정의 언어에서 日本語를 고르며, Obsidian 언어가 일본어면 첫 실행 때 자동으로 선택됩니다.

### Changed

- Notes summarized in Japanese, Simplified Chinese, or Traditional Chinese now use section headings in that language (Summary, Key insights, Genre, One-line summary, Details, Keywords & terms, Further exploration). They were English before. Other non-Korean languages keep English headings. (#12)
- 요약 언어가 일본어·중국어 간체·번체일 때 노트의 고정 제목을 해당 언어로 표기합니다. 이전에는 영어였습니다. 그 밖의 비한국어는 계속 영어 제목입니다. (#12)

### Fixed

- The error shown when a model's summary is missing the DETAILED section now follows the UI language. It used to follow the summary language (Korean or English only).
- 모델 요약에 DETAILED 섹션이 없을 때 나오는 오류 메시지가 UI 언어를 따릅니다. 이전에는 요약 언어 기준으로 한국어 또는 영어로만 나왔습니다.

## 1.0.0

- Initial release.
