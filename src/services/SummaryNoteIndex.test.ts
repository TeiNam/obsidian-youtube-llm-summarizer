import { describe, it, expect } from "vitest";
import type { App, CachedMetadata, TFile } from "obsidian";
import { SummaryNoteIndex, summaryNoteVideoId } from "./SummaryNoteIndex";

const VIDEO_A = "dQw4w9WgXcQ";
const VIDEO_B = "aaaaaaaaaaa";
/** 노트 하나. 색인은 TFile 객체 자체로 구분하므로 경로만 있으면 된다 */
const fakeFile = (path: string): TFile => ({ path }) as TFile;
const summaryCache = (videoId: string, tags: unknown = ["youtube-summary"]): CachedMetadata =>
  ({ frontmatter: { tags, url: `https://www.youtube.com/watch?v=${videoId}` } }) as unknown as CachedMetadata;

/** 노트와 프론트매터를 가진 가짜 볼트 */
function createApp(notes: Map<TFile, CachedMetadata | null>): App {
  return {
    vault: { getMarkdownFiles: () => [...notes.keys()] },
    metadataCache: { getFileCache: (file: TFile) => notes.get(file) ?? null },
  } as unknown as App;
}

describe("summaryNoteVideoId", () => {
  it("요약 노트 태그와 유튜브 url이 있는 노트만 영상 ID를 돌려준다", () => {
    expect(summaryNoteVideoId(summaryCache(VIDEO_A))).toBe(VIDEO_A);
    // 태그가 목록이 아니라 문자열 하나여도 인식한다.
    expect(summaryNoteVideoId(summaryCache(VIDEO_A, "youtube-summary"))).toBe(VIDEO_A);
    // 유튜브 주소를 적어 둔 일반 메모는 요약 노트가 아니다.
    expect(summaryNoteVideoId(summaryCache(VIDEO_A, ["clip"]))).toBeNull();
    expect(summaryNoteVideoId({ frontmatter: { tags: ["youtube-summary"] } } as unknown as CachedMetadata)).toBeNull();
    expect(summaryNoteVideoId(null)).toBeNull();
  });
});

describe("SummaryNoteIndex", () => {
  it("rebuild로 볼트의 요약 노트를 영상 ID로 찾는다", () => {
    const noteA = fakeFile("요약/a.md");
    const memo = fakeFile("메모.md");
    const index = new SummaryNoteIndex(createApp(new Map([[noteA, summaryCache(VIDEO_A)], [memo, null]])));
    index.rebuild();
    expect(index.get(VIDEO_A)).toBe(noteA);
    expect(index.has(VIDEO_B)).toBe(false);
  });

  it("노트가 바뀌거나 지워질 때 요약 노트 목록이 달라졌는지 알려준다", () => {
    const index = new SummaryNoteIndex(createApp(new Map()));
    index.rebuild();
    const note = fakeFile("요약/a.md");

    // 다른 기기에서 동기화된 요약 노트가 들어온다.
    expect(index.update(note, summaryCache(VIDEO_A))).toBe(true);
    expect(index.get(VIDEO_A)).toBe(note);
    // 본문만 고친 경우: 목록은 그대로다.
    expect(index.update(note, summaryCache(VIDEO_A))).toBe(false);
    // url을 바꾸면 다른 영상의 노트가 된다.
    expect(index.update(note, summaryCache(VIDEO_B))).toBe(true);
    expect(index.has(VIDEO_A)).toBe(false);
    expect(index.get(VIDEO_B)).toBe(note);
    // 요약 노트가 아닌 메모의 변경은 무시한다.
    expect(index.update(fakeFile("메모.md"), null)).toBe(false);

    expect(index.remove(note)).toBe(true);
    expect(index.has(VIDEO_B)).toBe(false);
    expect(index.remove(note)).toBe(false);
  });

  it("같은 영상의 요약 노트가 둘이면 하나를 지워도 남은 노트를 찾는다", () => {
    const first = fakeFile("a.md");
    const second = fakeFile("a 2.md");
    const index = new SummaryNoteIndex(createApp(new Map([[first, summaryCache(VIDEO_A)], [second, summaryCache(VIDEO_A)]])));
    index.rebuild();
    expect(index.get(VIDEO_A)).toBe(first);
    index.remove(first);
    expect(index.get(VIDEO_A)).toBe(second);
  });
});
