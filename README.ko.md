<div align="center">

# YouTube LLM Summarizer

**유튜브 영상을 Obsidian 공부 노트로, AI 모델은 내가 고른다**

[![CI](https://github.com/TeiNam/obsidian-youtube-llm-summarizer/actions/workflows/ci.yml/badge.svg)](https://github.com/TeiNam/obsidian-youtube-llm-summarizer/actions/workflows/ci.yml)
[![Release](https://img.shields.io/github/v/release/TeiNam/obsidian-youtube-llm-summarizer)](https://github.com/TeiNam/obsidian-youtube-llm-summarizer/releases)
[![License](https://img.shields.io/github/license/TeiNam/obsidian-youtube-llm-summarizer)](LICENSE)

![Obsidian](https://img.shields.io/badge/dynamic/json?url=https%3A%2F%2Fraw.githubusercontent.com%2FTeiNam%2Fobsidian-youtube-llm-summarizer%2Fmain%2Fmanifest.json&query=%24.minAppVersion&suffix=%2B&label=Obsidian&color=7C3AED&logo=obsidian&logoColor=white)
![TypeScript](https://img.shields.io/badge/TypeScript-6.0-3178C6?logo=typescript&logoColor=white)

[![Buy Me A Coffee](https://img.shields.io/badge/Buy%20Me%20A%20Coffee-FFDD00?style=for-the-badge&logo=buy-me-a-coffee&logoColor=black)](https://buymeacoffee.com/teinam)

[Obsidian 플러그인 페이지](https://community.obsidian.md/plugins/youtube-llm-summarizer) · [Quick Start](#quick-start) · [사용 안내](docs/guide.ko.md) · [개인정보와 비용](#개인정보네트워크비용) · [변경 이력](CHANGELOG.md)

[English](README.md) · **한국어** · [日本語](README.ja.md)

<img src="docs/assets/demo.gif" alt="사이드바에 NASA 영상 링크를 붙여 넣고 요약을 누른다. 요약이 끝나 노트를 열면 영상, 한줄 요약, 자세한 내용이 정리된 노트가 나온다" width="800">

</div>

유튜브 링크를 붙여 넣으면 한줄 요약, 예시를 곁들인 핵심 내용, 인사이트, 용어를 정리한 노트가 볼트에 생긴다.
긴 영상으로 공부하고, 나중에 검색하고 복습할 기록을 남기고 싶은 사람을 위해 만들었다.
자막은 플러그인이 직접 읽으므로 별도 서버, Python, yt-dlp, 오디오 다운로드가 필요 없다.

## 무엇이 좋은가

- **공부할 수 있는 노트가 나온다.** 뉴스, 강의, 기술, 비즈니스, 금융, 기타 중 장르를 가려 그에 맞게 요약하고, 노트 맨 위에 영상을 넣는다.
- **자막 언어를 가리지 않고, 20개 언어로 요약한다.** 자막이 요약 언어와 다르면 먼저 번역한다.
- **모델은 직접 고른다.** Amazon Bedrock, OpenAI, Claude, Gemini와 OpenAI 호환 서버를 지원한다. Ollama나 LM Studio 같은 로컬 서버를 쓰면 자막이 클라우드 AI로 나가지 않는다.
- **구독 채널을 따라잡는다.** 새 영상을 채널 그룹별로 보고, 자동 요약을 켜면 업로드 하루쯤 뒤 노트가 생긴다. 쇼츠는 제외한다.
- **빠진 내용을 숨기지 않는다.** 자막이 너무 길거나 모델 응답이 잘리면 일부만 저장하지 않고 멈춘 뒤 이유를 알려 준다.
- **다시 찾기 쉽다.** 채널, 업로드 날짜, 장르를 노트 속성에 넣어 검색이나 Dataview로 모아 볼 수 있다.

## Quick Start

Obsidian 1.13.0 이상(데스크톱·모바일)이 필요하다. AI 제공자의 API 키, Bedrock용 AWS 자격 증명, 로컬 모델 서버 중 하나도 준비한다.

1. Obsidian에서 **설정 → 커뮤니티 플러그인 → 탐색**을 열고 **YouTube LLM Summarizer**를 검색해 **설치**하고 **활성화**한다.
2. **설정 → YouTube LLM Summarizer**에서 **AI 제공자**를 고르고 키를 넣은 뒤 **모델 ID**를 확인한다. **모델 불러오기**를 누르면 그 키로 쓸 수 있는 모델이 나온다.
3. **요약 언어**를 정한다. 기본값은 한국어다.
4. **연결 테스트** 옆의 **테스트**를 누른다. 토큰을 조금 쓴다.
5. 왼쪽 리본의 유튜브 아이콘을 누르고, 영상 링크를 붙여 넣은 뒤 **요약**을 누른다.

끝나면 **요약이 완료되었습니다**와 **노트 열기** 링크가 나온다. 노트는 `YouTube Summaries` 폴더에 있다.

<details>
<summary>최신 릴리스에서 직접 설치</summary>

볼트 폴더에서 실행한 뒤 Obsidian을 다시 켜고 **설정 → 커뮤니티 플러그인**에서 활성화한다.

```bash
mkdir -p .obsidian/plugins/youtube-llm-summarizer
cd .obsidian/plugins/youtube-llm-summarizer
curl -fL --remote-name-all "https://github.com/TeiNam/obsidian-youtube-llm-summarizer/releases/latest/download/{main.js,manifest.json,styles.css}"
```

소스에서 빌드하려면 [개발 안내](docs/development.ko.md)를 본다.

</details>

## 동작 흐름

<img src="docs/assets/workflow.ko.svg" alt="링크나 구독 피드에서 영상을 고르면 플러그인이 유튜브에서 자막을 가져온다. 자막이 없으면 직접 붙여 넣는다. 요약 언어와 다르면 AI 제공자가 번역하고, 긴 자막은 나눠서 번역한다. 이어서 AI 제공자가 장르에 맞게 요약하고, 결과가 완성됐을 때만 플러그인이 노트로 저장한다." width="800">

붙여 넣은 자막은 언어를 알 수 없어 항상 번역을 거친다. 자동 요약은 켜 둔 채널을 하루에 한 번 점검해 같은 과정을 밟고, 자막이 아직 없으면 다음 날 다시 시도한다.

## 노트는 이렇게 생겼다

플러그인이 만드는 실제 노트 형식에 지어낸 내용을 채운 예시다.

```markdown
---
tags:
  - youtube-summary
date: 2026-12-26
url: https://www.youtube.com/watch?v=VIDEO_ID
channel: "공부 연구소"
published: 2026-12-20
genre: LECTURE
---

# 간격 반복 학습의 원리

![](https://www.youtube.com/watch?v=VIDEO_ID)

---

## 요약

🏷️ 장르: LECTURE

📌 한줄 요약
잊기 직전에 복습하면 기억이 점점 오래간다.

📋 핵심 내용
### 간격이 중요한 이유
- 기억은 배운 직후 가장 빨리 사라지므로 첫 복습은 다음 날 한다.
- 떠올리는 데 성공할 때마다 간격을 1일, 3일, 7일로 늘린다.

🔑 키워드 & 용어
- **망각 곡선**: 복습하지 않을 때 기억이 사라지는 속도

❓ 추가 탐색 주제
- 플래시카드 앱은 다음 간격을 어떻게 정할까?

## 핵심 인사이트

- 다시 읽기보다 떠올리기가 낫다. 무엇을 모르는지 드러나기 때문이다.
```

## AI 제공자

| 제공자 | 필요한 것 |
|---|---|
| Amazon Bedrock | AWS 리전, 모델 또는 추론 프로필 ID, 그리고 Bedrock API 키나 AWS 프로필(데스크톱 전용) |
| OpenAI 또는 OpenAI 호환 서버 | 기본 URL, 모델 ID, API 키. `localhost` 서버는 키가 없어도 된다 |
| Anthropic Claude | 모델 ID와 API 키 |
| Google Gemini | 모델 ID와 API 키 |

Ollama는 **OpenAI / OpenAI-compatible**을 고르고 기본 URL에 `http://localhost:11434/v1`을 넣는다. AWS SSO와 IAM Roles Anywhere를 포함한 제공자별 설정은 [사용 안내](docs/guide.ko.md#모델-설정)에 있다.

## 개인정보·네트워크·비용

- **계정과 요금.** 플러그인은 무료다. AI 제공자는 계정이 따로 필요하고 사용량에 따라 요금이 나올 수 있으며, 자막을 번역하면 토큰을 더 쓴다. 구독 피드에는 YouTube Data API 키가 필요하고, 링크 요약에는 필요 없다.
- **보내는 것.** 유튜브에 영상 페이지와 자막을 요청하고, 자막(파일명에 넣기엔 긴 제목이면 제목도)을 선택한 AI 제공자에게 보낸다. 대상은 Amazon Bedrock, OpenAI 또는 직접 지정한 호환 서버, Anthropic, Google Gemini다. 피드는 YouTube Data API를 쓴다. AWS 프로필을 쓰면 AWS 로그인 서비스에도 접속할 수 있다.
- **보내는 때.** 요약을 시작하거나, 피드를 열거나 새로 고치거나, 채널을 추가하거나, 모델을 불러오거나, 연결을 테스트할 때만 보낸다. 자동 요약은 예외다. 기본은 꺼짐이고, 켜면 Obsidian이 열려 있는 동안 하루에 한 번 채널을 점검해 매번 묻지 않고 AI 제공자를 쓴다.
- **영상 임베딩.** 노트마다 영상이 들어 있어 노트를 보면 유튜브 플레이어를 불러온다.
- **API 키.** 플러그인 데이터 파일이 아니라 기기별 Obsidian 시크릿 저장소에 보관한다.
- **클립보드.** **선택 영역·현재 노트·클립보드의 유튜브 링크 요약** 명령을 실행했고 선택 영역과 현재 노트에 링크가 없을 때만 읽는다. 유튜브 링크만 쓴다.
- **볼트 밖 파일.** AWS 프로필을 설정한 경우에만 AWS SDK가 `~/.aws/config`, `~/.aws/credentials`, SSO 캐시를 읽고, 프로필에 `credential_process`가 있으면 그 명령을 실행한다.
- **추적 없음.** 텔레메트리와 광고가 없다. 설정 화면의 후원 링크는 눌렀을 때만 열린다.

> [!NOTE]
> 자막 수집은 유튜브의 공개 플레이어 응답에 의존하므로, 유튜브가 이를 바꾸거나 요청을 제한하면 안 될 수 있다. 그럴 때는 자막을 직접 붙여 넣으면 된다.

## 문서

- [사용 안내](docs/guide.ko.md): 피드, 자동 요약, 여러 영상 요약, 전체 설정, 이전 버전에서 전환
- [개발 안내](docs/development.ko.md): 빌드, 테스트, 릴리스
- [변경 이력](CHANGELOG.md)

안내 문서는 영어와 한국어로 제공한다. 플러그인 UI는 영어, 한국어, 일본어를 지원한다.

## 기여

버그와 아이디어는 [Issues](https://github.com/TeiNam/obsidian-youtube-llm-summarizer/issues)에 남긴다. PR을 올리기 전에 `npm run lint`, `npm test`, `npm run build`를 실행한다.

## 라이선스

[MIT](LICENSE)
