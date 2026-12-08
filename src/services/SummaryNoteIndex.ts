// ============================================================
// 요약 노트 색인
// 볼트에 있는 요약 노트를 영상 ID로 찾는다. 노트는 볼트와 함께 동기화되므로
// 다른 기기에서 요약한 영상도 여기서 잡힌다.
// ============================================================

import type { App, CachedMetadata, TFile } from "obsidian";
import { extractVideoId } from "../utils/YouTubeUrlValidator";

/** 요약 노트 프론트매터에 붙이는 태그 */
export const SUMMARY_NOTE_TAG = "youtube-summary";

/** 프론트매터에 요약 노트 태그와 영상 url이 있으면 그 영상 ID, 아니면 null */
export function summaryNoteVideoId(cache: CachedMetadata | null | undefined): string | null {
  const frontmatter = cache?.frontmatter;
  if (!frontmatter || typeof frontmatter.url !== "string") return null;
  if (![frontmatter.tags].flat().includes(SUMMARY_NOTE_TAG)) return null;
  return extractVideoId(frontmatter.url);
}

/**
 * 영상 ID → 요약 노트.
 * 처음 한 번 볼트를 훑고(rebuild), 이후에는 노트가 바뀌거나 지워질 때만 갱신한다.
 * 노트는 TFile 객체로 기억한다. 이름을 바꾸거나 폴더를 옮겨도 Obsidian이 같은 객체의 경로만 바꾸기 때문이다.
 */
export class SummaryNoteIndex {
  private videoIdByFile = new Map<TFile, string>();
  private fileByVideoId = new Map<string, TFile>();

  constructor(private app: App) {}

  /** 볼트 전체를 다시 읽는다 */
  rebuild(): void {
    this.videoIdByFile.clear();
    this.fileByVideoId.clear();
    for (const file of this.app.vault.getMarkdownFiles()) {
      this.add(file, summaryNoteVideoId(this.app.metadataCache.getFileCache(file)));
    }
  }

  /** 노트 내용이 바뀌었을 때 부른다. 요약 노트 목록이 달라졌으면 true */
  update(file: TFile, cache: CachedMetadata | null): boolean {
    const videoId = summaryNoteVideoId(cache);
    if (this.videoIdByFile.get(file) === (videoId ?? undefined)) return false;
    this.remove(file);
    this.add(file, videoId);
    return true;
  }

  /** 노트가 지워졌을 때 부른다. 요약 노트였으면 true */
  remove(file: TFile): boolean {
    const videoId = this.videoIdByFile.get(file);
    if (videoId === undefined) return false;
    this.videoIdByFile.delete(file);
    if (this.fileByVideoId.get(videoId) === file) {
      this.fileByVideoId.delete(videoId);
      // 같은 영상의 요약 노트가 하나 더 있으면 그 노트를 대신 쓴다.
      for (const [other, otherId] of this.videoIdByFile) {
        if (otherId === videoId) {
          this.fileByVideoId.set(videoId, other);
          break;
        }
      }
    }
    return true;
  }

  get(videoId: string): TFile | undefined {
    return this.fileByVideoId.get(videoId);
  }

  has(videoId: string): boolean {
    return this.fileByVideoId.has(videoId);
  }

  private add(file: TFile, videoId: string | null): void {
    if (!videoId) return;
    this.videoIdByFile.set(file, videoId);
    if (!this.fileByVideoId.has(videoId)) this.fileByVideoId.set(videoId, file);
  }
}
