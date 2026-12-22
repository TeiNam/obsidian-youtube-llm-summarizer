// ============================================================
// 노트 생성 서비스
// 마크다운 노트를 생성하고 옵시디언 Vault에 저장하는 서비스
// YAML 프론트매터, 영상 임베딩, 요약 내용을 포함한 노트 생성
// ============================================================

import { App, TFile, TFolder, normalizePath } from "obsidian";
import { NoteContent } from "../models/types";
import { summaryLabels } from "./summaryLabels";
import { SUMMARY_NOTE_TAG } from "./SummaryNoteIndex";

/**
 * 파일명 최대 바이트 수 (제목 부분 기준)
 * 대부분 파일시스템의 basename 한도는 255바이트. 날짜 접두사("YY-MM-DD ")·
 * 확장자(".md")·중복 시 타임스탬프 여유를 두고 200바이트로 캡.
 * 한글은 UTF-8에서 글자당 3바이트이므로 바이트 기준으로 잘라야 안전하다.
 */
const MAX_FILENAME_BYTES = 200;

/**
 * 제어 문자 여부 판정 (U+0000~U+001F, U+007F)
 * 정규식 리터럴에 제어 문자를 직접 넣으면 소스가 깨질 수 있어 코드로 판정한다.
 */
function isControlChar(codePoint: number): boolean {
  return codePoint <= 0x1f || codePoint === 0x7f;
}

/**
 * 문자열을 코드포인트 경계를 지키며 최대 바이트 수까지 자른다.
 * for...of는 코드포인트 단위로 순회하므로 서로게이트 페어(이모지 등)가 깨지지 않는다.
 */
function truncateToBytes(str: string, maxBytes: number): string {
  const encoder = new TextEncoder();
  let bytes = 0;
  let result = "";
  for (const char of str) {
    const charBytes = encoder.encode(char).length;
    if (bytes + charBytes > maxBytes) break;
    bytes += charBytes;
    result += char;
  }
  return result;
}

/** 파일명 한도를 넘겨 자른 제목 끝에 붙이는 말줄임표 (UTF-8 3바이트) */
const ELLIPSIS = "…";

function byteLength(str: string): number {
  return new TextEncoder().encode(str).length;
}

/** OS·옵시디언이 파일명에 허용하지 않는 문자를 지우고 공백을 정리한다. 길이는 줄이지 않는다 */
function cleanFileName(title: string): string {
  // 1) 제어 문자 제거 (코드포인트 단위 순회로 서로게이트 페어 보존)
  let cleaned = "";
  for (const char of title) {
    if (!isControlChar(char.codePointAt(0)!)) cleaned += char;
  }
  return cleaned
    // 2) OS 예약 문자(\ / : * ? " < > |)와 옵시디언 링크 문법 문자(# ^ [ ]) 제거
    .replace(/[\\/:*?"<>|#^[\]]/g, "")
    // 3) 개행·탭·연속 공백을 단일 공백으로 정리
    .replace(/\s+/g, " ")
    .trim();
}

/**
 * 바이트 한도에 맞춘다. 넘치면 단어 중간이 아니라 마지막 공백에서 자르고 말줄임표를 붙인다.
 * 공백이 없거나 앞쪽 절반에만 있으면(일본어·중국어 등) 글자 경계에서 자른다.
 * 끝의 점·공백은 지운다(Windows에서 후행 점/공백 금지).
 */
function fitToBytes(text: string, maxBytes: number): string {
  if (byteLength(text) <= maxBytes) return text.replace(/[.\s]+$/, "");
  const cut = truncateToBytes(text, maxBytes - byteLength(ELLIPSIS));
  const space = cut.lastIndexOf(" ");
  const base = space > cut.length / 2 ? cut.slice(0, space) : cut;
  // 잘린 자리에 매달린 구분 기호·여는 괄호도 지운다 ("제목 - 부…" → "제목…")
  return `${base.replace(/[\s.,·~&+–—(（「『【《〈“‘-]+$/, "")}${ELLIPSIS}`;
}

/**
 * 파일명에 사용할 수 없는 특수 문자를 제거하고 길이를 제한하는 함수
 * 옵시디언 및 OS 파일 시스템에서 허용되지 않는 문자를 제거하고,
 * 너무 긴 제목은 단어 경계에서 잘라 말줄임표를 붙인다(파일 생성 실패 방지).
 * @param title - 원본 제목 문자열
 * @returns 특수 문자가 제거되고 길이가 제한된 안전한 파일명
 */
export function sanitizeFileName(title: string): string {
  // 모든 문자가 제거된 경우 기본 파일명 사용
  return fitToBytes(cleanFileName(title), MAX_FILENAME_BYTES) || "Untitled";
}

/** 제목이 파일명 한도를 넘어 잘리는가. 넘으면 요약할 때 모델에게 파일명용 짧은 제목을 받는다 */
export function needsShortTitle(title: string): boolean {
  return byteLength(cleanFileName(title)) > MAX_FILENAME_BYTES;
}

/** "YYYY-MM-DD..." 형식(ISO 8601)의 앞 날짜 부분. 형식이 아니면 undefined */
function toIsoDate(uploadDate?: string): string | undefined {
  const date = uploadDate?.slice(0, 10);
  return date && /^\d{4}-\d{2}-\d{2}$/.test(date) ? date : undefined;
}

/**
 * 마크다운 노트 생성 서비스 클래스
 * 유튜브 영상 요약 내용을 옵시디언 마크다운 노트로 변환하고 저장
 */
export class NoteCreator {
  private app: App;
  private savePath: string;

  /**
   * @param app - 옵시디언 App 인스턴스 (Vault API 접근용)
   * @param savePath - 노트 저장 폴더 경로 (예: "YouTube Summaries")
   */
  constructor(app: App, savePath: string) {
    this.app = app;
    // 사용자가 입력한 폴더 경로의 중복·앞뒤 슬래시를 정리한다. 빈 경로는 볼트 루트를 뜻한다.
    const normalized = normalizePath(savePath);
    this.savePath = normalized === "/" ? "" : normalized;
  }

  /**
   * 시스템 로컬 시간 기준 YYYY-MM-DD 형식의 날짜 문자열을 반환
   */
  private getLocalDateString(): string {
    const now = new Date();
    const year = now.getFullYear();
    const month = String(now.getMonth() + 1).padStart(2, "0");
    const day = String(now.getDate()).padStart(2, "0");
    return `${year}-${month}-${day}`;
  }

  /**
   * 시스템 로컬 시간 기준 YY-MM-DD 형식의 날짜 접두사를 반환
   */
  private getLocalDatePrefix(): string {
    const now = new Date();
    const year = String(now.getFullYear()).slice(2);
    const month = String(now.getMonth() + 1).padStart(2, "0");
    const day = String(now.getDate()).padStart(2, "0");
    return `${year}-${month}-${day}`;
  }

  /**
   * NoteContent 객체를 마크다운 문자열로 변환하는 순수 함수
   * YAML 프론트매터, 영상 임베딩, 요약 내용, 핵심 인사이트를 포함
   * @param content - 노트 생성용 콘텐츠 객체
   * @returns 마크다운 형식의 문자열
   */
  generateMarkdown(content: NoteContent): string {
    const today = this.getLocalDateString(); // 시스템 로컬 시간 기준 YYYY-MM-DD

    // YAML 프론트매터 생성. 채널명은 외부 값이라 콜론·따옴표가 있어도 깨지지 않게 JSON 문자열(YAML 큰따옴표)로 쓴다.
    const frontmatter = [
      "---",
      "tags:",
      `  - ${SUMMARY_NOTE_TAG}`,
      `date: ${today}`,
      `url: ${content.videoUrl}`,
      ...(content.channel ? [`channel: ${JSON.stringify(content.channel)}`] : []),
      ...(content.published ? [`published: ${content.published}`] : []),
      ...(content.genre ? [`genre: ${content.genre}`] : []),
      "---",
    ].join("\n");

    // h1 헤더 (영상 제목)
    const header = `# ${content.videoTitle}`;

    // 옵시디언 네이티브 임베딩 문법 (원본 URL 사용)
    const embed = `![](${content.videoUrl})`;

    // 구분선
    const separator = "---";

    // 마크다운 조립
    const parts: string[] = [frontmatter, "", header, "", embed, "", separator];

    // 요약 섹션
    parts.push("");
    const labels = summaryLabels(content.language);
    parts.push(`## ${labels.summary}`);
    parts.push("");
    parts.push(content.summary);

    // 핵심 인사이트 섹션
    if (content.keyPoints && content.keyPoints.length > 0) {
      parts.push("");
      parts.push(`## ${labels.insights}`);
      parts.push("");
      for (const point of content.keyPoints) {
        parts.push(`- ${point}`);
      }
    }

    return parts.join("\n");
  }

  /**
   * 파일 경로를 결정하는 메서드
   * 동일 제목의 파일이 이미 존재하면 타임스탬프를 추가하여 중복 방지
   * Property 6 테스트에서 직접 접근 가능하도록 public으로 구현
   * @param title - 영상 제목 (파일명으로 사용)
   * @returns 고유한 파일 경로 문자열
   */
  async resolveFilePath(title: string): Promise<string> {
    const safeName = sanitizeFileName(title);
    const basePath = normalizePath(`${this.savePath}/${safeName}.md`);

    // 동일 파일명이 존재하는지 확인
    const existingFile = this.app.vault.getAbstractFileByPath(basePath);

    if (!existingFile) {
      return basePath;
    }

    // 중복 시 타임스탬프 추가: {title} ({timestamp}).md
    const timestamp = Date.now();
    return normalizePath(`${this.savePath}/${safeName} (${timestamp}).md`);
  }

  /**
   * 저장 폴더가 존재하는지 확인하고, 없으면 자동 생성
   * 중첩 폴더 경로도 지원 (예: "Notes/YouTube Summaries")
   * 상위 폴더부터 순차적으로 생성
   */
  private async ensureFolderExists(): Promise<void> {
    const folder = this.app.vault.getAbstractFileByPath(this.savePath);

    if (folder instanceof TFolder) {
      return; // 폴더가 이미 존재
    }

    // 중첩 경로를 분할하여 상위 폴더부터 순차 생성
    const parts = this.savePath.split("/").filter((p) => p.length > 0);
    let currentPath = "";

    for (const part of parts) {
      currentPath = currentPath ? `${currentPath}/${part}` : part;
      const existing = this.app.vault.getAbstractFileByPath(currentPath);
      if (!existing) {
        await this.app.vault.createFolder(currentPath);
      }
    }
  }

  /**
   * ISO 8601 업로드 날짜를 YY-MM-DD 접두사로 변환
   * 유효하지 않으면(빈 값/형식 불일치) null 반환
   * @param uploadDate - ISO 8601 형식의 업로드 날짜 (예: "2024-06-15T10:30:00Z")
   */
  private toDatePrefix(uploadDate?: string): string | null {
    // "YYYY-MM-DD..." → "YY-MM-DD"
    return toIsoDate(uploadDate)?.slice(2) ?? null;
  }

  /**
   * 노트를 생성하고 Vault에 저장하는 메서드
   * 저장 폴더 자동 생성, 마크다운 변환, 파일 생성을 순차적으로 수행
   * 파일명 접두사는 업로드 날짜(YY-MM-DD)를 우선 사용하고,
   * 업로드 날짜가 없으면 오늘 날짜로 폴백
   * @param content - 노트 생성용 콘텐츠 객체
   * @param uploadDate - ISO 8601 형식의 영상 업로드 날짜 (선택사항)
   * @returns 생성된 TFile 객체
   */
  async createNote(content: NoteContent, uploadDate?: string): Promise<TFile> {
    // 저장 폴더 존재 확인 및 자동 생성
    await this.ensureFolderExists();

    // 업로드 날짜 우선, 없으면 오늘 날짜(YY-MM-DD)로 폴백
    const datePrefix = this.toDatePrefix(uploadDate) ?? this.getLocalDatePrefix();
    // 모델이 파일명용으로 줄인 제목이 있으면 그것을 쓰고, 정리 후 남는 글자가 없으면 원래 제목으로 돌아간다
    const safeName = fitToBytes(cleanFileName(content.shortTitle ?? ""), MAX_FILENAME_BYTES)
      || sanitizeFileName(content.videoTitle);
    const filePath = normalizePath(`${this.savePath}/${datePrefix} ${safeName}.md`);

    // 마크다운 콘텐츠 생성
    const markdown = this.generateMarkdown({ ...content, published: toIsoDate(uploadDate) });

    // Vault API로 파일 생성
    const file = await this.app.vault.create(filePath, markdown);

    return file;
  }
}
