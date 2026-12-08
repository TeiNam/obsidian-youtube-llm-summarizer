import { describe, it, expect, vi, beforeEach, afterEach } from "vitest";
import { t } from "../i18n";
import { ChannelVideos, DEFAULT_SETTINGS, PluginSettings, SummaryStage, VideoItem } from "../models/types";
import {
  AUTO_SUMMARY_DELAY_MS, AUTO_SUMMARY_GIVE_UP_MS, AutoSummarizer, AutoSummarizerDependencies, autoSummaryBlocker,
  selectAutoSummaryVideos,
} from "./AutoSummarizer";
import { InputTooLongError } from "./SummaryEngine";

const NOW = Date.parse("2026-11-20T00:00:00Z");
const ENABLED_AT = "2026-11-10T00:00:00Z";
const hoursAgo = (hours: number): string => new Date(NOW - hours * 60 * 60 * 1000).toISOString();
const video = (videoId: string, publishedAt: string, channelId = "UC1"): VideoItem =>
  ({ videoId, title: `제목 ${videoId}`, channelId, channelTitle: channelId, publishedAt, thumbnailUrl: "" });
const channel = (channelId: string, autoSummarizeSince?: string) =>
  ({ channelId, channelTitle: channelId, thumbnailUrl: "", autoSummarizeSince });
const feed = (channelId: string, videos: VideoItem[]): ChannelVideos => ({ channelId, channelTitle: channelId, videos });

const SETTINGS: PluginSettings = {
  ...DEFAULT_SETTINGS,
  language: "ko",
  bedrockBearerToken: "token",
  youtubeDataApiKey: "data-key",
  subscriptionSaveFolderPath: "구독",
  monitoredChannels: [{ ...channel("UC1", ENABLED_AT), saveFolderPath: "채널폴더" }, channel("UC2")],
  summarizedVideoIds: ["done"],
  autoSummaryFailedVideoIds: ["gave-up"],
};

describe("selectAutoSummaryVideos", () => {
  it("자동 요약을 켠 뒤 올라와 하루가 지났고 아직 요약하지도 포기하지도 않은 영상만 고른다", () => {
    const picked = selectAutoSummaryVideos([
      feed("UC1", [
        video("ready", hoursAgo(25)),
        video("exactly-one-day", new Date(NOW - AUTO_SUMMARY_DELAY_MS).toISOString()),
        video("too-new", hoursAgo(23)),
        video("before-enable", "2026-11-09T23:59:59Z"),
        video("done", hoursAgo(48)),
        video("gave-up", hoursAgo(48)),
        video("bad-date", "날짜 아님"),
      ]),
      feed("UC2", [video("toggle-off", hoursAgo(48), "UC2")]),
    ], SETTINGS, NOW, (videoId) => videoId === "done");
    expect(picked.map((item) => item.videoId)).toEqual(["ready", "exactly-one-day"]);
  });
});

describe("AutoSummarizer", () => {
  type Summarize = AutoSummarizerDependencies["createService"] extends (path: string) => { summarize: infer Fn } ? Fn : never;

  // 업로드 후 7일 기한을 재려고 현재 시각만 고정한다.
  beforeEach(() => {
    vi.useFakeTimers({ now: NOW, toFake: ["Date"] });
  });
  afterEach(() => {
    vi.useRealTimers();
  });

  /** syncedNotes: 다른 기기에서 만들어 동기화된 요약 노트의 영상 ID (이 기기의 기록에는 없다) */
  function setup(summarize: unknown, settings: PluginSettings = SETTINGS, syncedNotes: string[] = []) {
    let current = settings;
    const deps = {
      getSettings: () => current,
      fetchVideos: vi.fn(async (_settings: PluginSettings) => [feed("UC1", [video("ready", hoursAgo(48))])]),
      createService: vi.fn((_saveFolderPath: string) => ({ summarize: summarize as Summarize })),
      markSummarized: vi.fn(async (videoId: string) => {
        current = { ...current, summarizedVideoIds: [...current.summarizedVideoIds, videoId] };
      }),
      markFailed: vi.fn(async (videoId: string) => {
        current = { ...current, autoSummaryFailedVideoIds: [...current.autoSummaryFailedVideoIds, videoId] };
      }),
      isSummarized: (videoId: string) => current.summarizedVideoIds.includes(videoId) || syncedNotes.includes(videoId),
      markChecked: vi.fn(async (checkedAt: string, _pendingCount: number) => {
        current = { ...current, autoSummaryCheckedAt: checkedAt };
      }),
      notify: vi.fn(),
    };
    /** 다음 날 점검 시점이 된 것처럼 마지막 점검 시각을 하루 전으로 돌린다 */
    const nextDay = (): void => {
      current = { ...current, autoSummaryCheckedAt: new Date(Date.now() - AUTO_SUMMARY_DELAY_MS).toISOString() };
    };
    return { deps, auto: new AutoSummarizer(deps), nextDay };
  }

  it("대상 영상을 채널 폴더에 요약하고 완료로 기록한 뒤 알린다", async () => {
    const summarize = vi.fn().mockResolvedValue({});
    const { deps, auto } = setup(summarize);
    await auto.run();
    // 자동 요약을 켠 채널만 조회한다.
    expect(deps.fetchVideos.mock.calls[0][0].monitoredChannels.map((item) => item.channelId)).toEqual(["UC1"]);
    expect(deps.createService).toHaveBeenCalledWith("채널폴더");
    expect(summarize).toHaveBeenCalledWith(
      "https://www.youtube.com/watch?v=ready", "ko", expect.any(Function), undefined, hoursAgo(48)
    );
    expect(deps.markSummarized).toHaveBeenCalledWith("ready");
    expect(deps.notify).toHaveBeenCalledWith(t("ko").noticeAutoSummarized("제목 ready"));
    expect(deps.markChecked).toHaveBeenCalledWith(new Date(NOW).toISOString(), 0);
  });

  it("업로드 후 하루가 안 된 영상은 요약하지 않고 대기 영상으로 센다", async () => {
    const summarize = vi.fn().mockResolvedValue({});
    const { deps, auto } = setup(summarize);
    deps.fetchVideos.mockResolvedValue([feed("UC1", [video("too-new", hoursAgo(3)), video("ready", hoursAgo(48))])]);
    await auto.run();
    expect(summarize).toHaveBeenCalledOnce();
    expect(deps.markChecked).toHaveBeenCalledWith(new Date(NOW).toISOString(), 1);
  });

  it("채널에 요약 언어를 따로 정했으면 그 언어로 요약한다", async () => {
    const summarize = vi.fn().mockResolvedValue({});
    const { auto } = setup(summarize, {
      ...SETTINGS,
      monitoredChannels: [{ ...channel("UC1", ENABLED_AT), summaryLanguage: "ja" }],
    });
    await auto.run();
    expect(summarize).toHaveBeenCalledWith(
      "https://www.youtube.com/watch?v=ready", "ja", expect.any(Function), undefined, hoursAgo(48)
    );
  });

  it("채널 점검은 하루에 한 번만 한다", async () => {
    const { deps, auto, nextDay } = setup(vi.fn().mockResolvedValue({}));
    await auto.run();
    expect(deps.markChecked).toHaveBeenCalledOnce();
    // 같은 날에는 타이머가 다시 불러도, Obsidian을 다시 켜도(새 인스턴스) 조회하지 않는다.
    await auto.run();
    await new AutoSummarizer(deps).run();
    expect(deps.fetchVideos).toHaveBeenCalledOnce();
    nextDay();
    await auto.run();
    expect(deps.fetchVideos).toHaveBeenCalledTimes(2);
    // 명령으로 지금 점검하면 하루를 기다리지 않는다.
    await expect(auto.run(true)).resolves.toBe(true);
    expect(deps.fetchVideos).toHaveBeenCalledTimes(3);
  });

  it("하루가 지나도 자막이 없으면 실패로 알리지 않고 다음 날 점검 때 다시 시도한다", async () => {
    const summarize = vi.fn().mockRejectedValueOnce(new Error("자막 없음")).mockResolvedValue({});
    const { deps, auto, nextDay } = setup(summarize);
    await auto.run();
    expect(deps.markSummarized).not.toHaveBeenCalled();
    expect(deps.notify).not.toHaveBeenCalled();
    // 자막을 기다리는 영상은 대기 영상으로 센다.
    expect(deps.markChecked).toHaveBeenLastCalledWith(new Date(NOW).toISOString(), 1);
    await auto.run();
    expect(summarize).toHaveBeenCalledOnce();
    nextDay();
    await auto.run();
    expect(summarize).toHaveBeenCalledTimes(2);
    expect(deps.markSummarized).toHaveBeenCalledWith("ready");
  });

  it("업로드 후 7일이 지나도 요약하지 못하면 한 번 알리고 포기한다 (회원 전용 영상 등)", async () => {
    const summarize = vi.fn().mockRejectedValue(new Error("자막 없음"));
    const { deps, auto, nextDay } = setup(summarize);
    await auto.run();
    expect(deps.notify).not.toHaveBeenCalled();

    // 업로드(이틀 전)로부터 7일이 되는 날의 점검
    vi.setSystemTime(NOW + AUTO_SUMMARY_GIVE_UP_MS - 2 * AUTO_SUMMARY_DELAY_MS);
    nextDay();
    await auto.run();
    expect(deps.markFailed).toHaveBeenCalledExactlyOnceWith("ready");
    expect(deps.notify).toHaveBeenCalledExactlyOnceWith(t("ko").noticeAutoSummaryFailed("제목 ready", "자막 없음"));

    // Obsidian을 다시 켜도(새 인스턴스) 다시 시도하지 않는다.
    nextDay();
    await new AutoSummarizer(deps).run();
    expect(summarize).toHaveBeenCalledTimes(2);
  });

  it("자막이 최대 입력 글자 수를 넘으면(긴 라이브 다시보기 등) 기다리지 않고 바로 알리고 포기한다", async () => {
    const summarize = vi.fn().mockRejectedValue(new InputTooLongError("입력이 너무 김"));
    const { deps, auto, nextDay } = setup(summarize);
    await auto.run();
    expect(deps.markFailed).toHaveBeenCalledExactlyOnceWith("ready");
    expect(deps.notify).toHaveBeenCalledExactlyOnceWith(t("ko").noticeAutoSummaryFailed("제목 ready", "입력이 너무 김"));
    nextDay();
    await auto.run();
    expect(summarize).toHaveBeenCalledOnce();
  });

  it("모델 호출까지 간 뒤 실패한 영상은 알리고, 비용이 반복되지 않게 다시 시도하지 않는다", async () => {
    const summarize = vi.fn(async (_url: string, _language: string, onProgress: (stage: string) => void) => {
      onProgress(SummaryStage.SUMMARIZING);
      throw new Error("응답 잘림");
    });
    const { deps, auto, nextDay } = setup(summarize);
    await auto.run();
    nextDay();
    await auto.run();
    // Obsidian을 다시 켜도(새 인스턴스) 다시 시도하지 않는다.
    nextDay();
    await new AutoSummarizer(deps).run();
    expect(summarize).toHaveBeenCalledOnce();
    expect(deps.markFailed).toHaveBeenCalledExactlyOnceWith("ready");
    expect(deps.notify).toHaveBeenCalledExactlyOnceWith(t("ko").noticeAutoSummaryFailed("제목 ready", "응답 잘림"));
  });

  it("다른 기기에서 만든 요약 노트가 있는 영상은 다시 요약하지 않는다", async () => {
    const summarize = vi.fn().mockResolvedValue({});
    const { deps, auto } = setup(summarize, SETTINGS, ["ready"]);
    await auto.run();
    expect(summarize).not.toHaveBeenCalled();
    expect(deps.markChecked).toHaveBeenCalledOnce();
  });

  it("돌릴 수 없는 이유를 사용자가 읽을 문구로 알려준다", () => {
    const tr = t("ko");
    expect(autoSummaryBlocker(SETTINGS)).toBeNull();
    expect(autoSummaryBlocker({ ...SETTINGS, monitoredChannels: [channel("UC2")] })).toBe(tr.noticeAutoSummaryNoChannels);
    expect(autoSummaryBlocker({ ...SETTINGS, youtubeDataApiKey: " " })).toBe(tr.infoFeedNeedsKey);
    expect(autoSummaryBlocker({ ...SETTINGS, bedrockBearerToken: "" })).toEqual(expect.any(String));
  });

  it("자동 요약을 켠 채널이 없거나 요약할 수 없는 설정이면 아무 요청도 하지 않는다", async () => {
    for (const settings of [
      { ...SETTINGS, monitoredChannels: [channel("UC2")] },
      { ...SETTINGS, youtubeDataApiKey: " " },
      { ...SETTINGS, bedrockBearerToken: "" },
    ]) {
      const { deps, auto } = setup(vi.fn(), settings);
      await auto.run();
      expect(deps.fetchVideos).not.toHaveBeenCalled();
    }
  });
});
