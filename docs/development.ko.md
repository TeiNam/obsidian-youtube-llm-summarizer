# 개발 안내

[English](development.md) · **한국어** · [README로 돌아가기](../README.ko.md)

CI는 Node.js 24를 사용합니다.

## 소스에서 빌드

```bash
git clone https://github.com/TeiNam/obsidian-youtube-llm-summarizer.git
cd obsidian-youtube-llm-summarizer

# 의존성 설치
npm ci

# 테스트와 프로덕션 빌드
npm test
npm run build
```

`main.js`, `manifest.json`, `styles.css`를 볼트의 `.obsidian/plugins/youtube-llm-summarizer/`에 복사한 다음 플러그인을 활성화합니다. AWS SDK와 요약 프롬프트는 `main.js`에 포함됩니다.

## 명령

```bash
npm run dev   # 변경 감지 빌드
npm run lint  # Obsidian 플러그인 가이드라인 검사 (eslint-plugin-obsidianmd)
npm test      # 자막·요약·인증·노트·피드 테스트
npm run build # 타입 검사 + 배포 번들
```

## 릴리스

`manifest.json`의 `version`과 같은 이름의 태그(예: `1.0.0`)를 푸시하면 GitHub Actions가 린트·테스트·빌드와 빌드 출처 증명 생성 후 `main.js`, `manifest.json`, `styles.css`를 릴리스 초안에 첨부합니다.

## 코드 위치

핵심 구현은 `YouTubeCaptionClient.ts`(자막), `AiModelClient.ts`(인증·모델 호출), `SummaryEngine.ts`(번역·요약 형식), `SummarizerService.ts`(노트 저장까지의 전체 흐름)에 있습니다.
