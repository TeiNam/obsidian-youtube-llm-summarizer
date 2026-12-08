import { t } from "../i18n";
import { ChannelVideos, PluginSettings, SummaryStage, VideoItem } from "../models/types";
import { resolveChannelSaveFolderPath, resolveChannelSummaryLanguage } from "../views/FeedView";
import { getAiConfigurationError } from "./AiModelClient";
import { InputTooLongError } from "./SummaryEngine";
import type { SummarizerService } from "./SummarizerService";

/** 업로드 후 자동 자막이 만들어지기를 기다리는 시간 */
export const AUTO_SUMMARY_DELAY_MS = 24 * 60 * 60 * 1000;
/** 채널 점검 주기: 하루에 한 번만 조회한다 */
export const AUTO_SUMMARY_CHECK_INTERVAL_MS = 24 * 60 * 60 * 1000;
/** 점검할 때가 됐는지 확인하는 타이머 주기 (네트워크 요청 없음) */
export const AUTO_SUMMARY_TIMER_MS = 60 * 60 * 1000;
/** Obsidian을 켠 뒤 첫 점검까지 기다리는 시간. 다른 기기에서 만든 노트가 동기화될 시간을 준다 */
export const AUTO_SUMMARY_STARTUP_DELAY_MS = 5 * 60 * 1000;
/** 업로드 후 이만큼 지나도 요약하지 못하면 포기한다. 자막이 그때까지 없으면 앞으로도 없을 가능성이 크다 */
export const AUTO_SUMMARY_GIVE_UP_MS = 7 * 24 * 60 * 60 * 1000;

/** 이 단계에 들어서면 모델을 호출해 비용이 발생한다 */
const MODEL_STAGES: string[] = [SummaryStage.TRANSLATING, SummaryStage.SUMMARIZING];

export interface AutoSummarizerDependencies {
  getSettings(): PluginSettings;
  fetchVideos(settings: PluginSettings): Promise<ChannelVideos[]>;
  createService(saveFolderPath: string): Pick<SummarizerService, "summarize">;
  markSummarized(videoId: string): Promise<void>;
  /** 자동 요약을 포기한 영상으로 저장한다. Obsidian을 다시 켜도 다시 시도하지 않기 위함 */
  markFailed(videoId: string): Promise<void>;
  /** 이 기기의 요약 기록이나 볼트의 요약 노트(다른 기기에서 만든 것 포함)가 있는지 */
  isSummarized(videoId: string): boolean;
  /** 점검을 마친 시각과 아직 요약을 기다리는 영상 수를 저장한다. Obsidian을 다시 켜도 하루 한 번만 점검하기 위함 */
  markChecked(checkedAt: string, pendingCount: number): Promise<void>;
  notify(message: string): void;
}

/** 자동 요약을 기다리는 영상: 자동 요약을 켠 뒤 올라왔고, 아직 요약하지도 포기하지도 않은 영상 */
export function pendingAutoSummaryVideos(
  channelVideos: ChannelVideos[],
  settings: PluginSettings,
  isSummarized: (videoId: string) => boolean
): VideoItem[] {
  return channelVideos.flatMap((group) => {
    const enabledSince = settings.monitoredChannels
      .find((channel) => channel.channelId === group.channelId)?.autoSummarizeSince;
    if (!enabledSince) return [];
    const enabledAt = Date.parse(enabledSince);
    return group.videos.filter((video) => Date.parse(video.publishedAt) >= enabledAt
      && !isSummarized(video.videoId)
      && !settings.autoSummaryFailedVideoIds.includes(video.videoId));
  });
}

/** 자동 요약 대상: 기다리는 영상 중 업로드 후 하루가 지난 영상 */
export function selectAutoSummaryVideos(
  channelVideos: ChannelVideos[],
  settings: PluginSettings,
  now: number,
  isSummarized: (videoId: string) => boolean
): VideoItem[] {
  return pendingAutoSummaryVideos(channelVideos, settings, isSummarized)
    .filter((video) => now - Date.parse(video.publishedAt) >= AUTO_SUMMARY_DELAY_MS);
}

/** 자동 요약을 돌릴 수 없는 이유 (사용자에게 보여줄 문구). 돌릴 수 있으면 null */
export function autoSummaryBlocker(settings: PluginSettings): string | null {
  const tr = t(settings.language);
  if (!settings.monitoredChannels.some((channel) => channel.autoSummarizeSince)) return tr.noticeAutoSummaryNoChannels;
  if (!settings.youtubeDataApiKey.trim()) return tr.infoFeedNeedsKey;
  return getAiConfigurationError(settings) ?? null;
}

/** 자동 요약을 켠 채널의 새 영상을 하루에 한 번 점검해 요약 노트로 만든다 */
export class AutoSummarizer {
  private isRunning = false;

  constructor(private deps: AutoSummarizerDependencies) {}

  /**
   * 점검할 때가 됐으면 채널을 점검한다. isForced면 하루 한 번 간격을 기다리지 않는다 (명령으로 지금 점검).
   * 점검했으면 true, 이미 점검 중이거나 돌릴 수 없거나 아직 때가 아니면 false
   */
  async run(isForced = false): Promise<boolean> {
    if (this.isRunning) return false;
    const settings = this.deps.getSettings();
    if (autoSummaryBlocker(settings)) return false;
    const channels = settings.monitoredChannels.filter((channel) => channel.autoSummarizeSince);
    const now = Date.now();
    const checkedAt = Date.parse(settings.autoSummaryCheckedAt);
    if (!isForced && now - checkedAt < AUTO_SUMMARY_CHECK_INTERVAL_MS) return false;

    this.isRunning = true;
    try {
      const fetched = await this.deps.fetchVideos({ ...settings, monitoredChannels: channels });
      const isSummarized = (videoId: string): boolean => this.deps.isSummarized(videoId);
      for (const video of selectAutoSummaryVideos(fetched, settings, now, isSummarized)) {
        // 점검 도중 사용자가 직접 요약했거나 다른 기기의 노트가 동기화된 영상은 건너뛴다.
        if (isSummarized(video.videoId)) continue;
        await this.summarize(video, settings, now);
      }
      // 이번 점검에서 포기한 영상까지 반영된 최신 설정으로 센다.
      const pendingCount = pendingAutoSummaryVideos(fetched, this.deps.getSettings(), isSummarized).length;
      await this.deps.markChecked(new Date(now).toISOString(), pendingCount);
      return true;
    } finally {
      this.isRunning = false;
    }
  }

  private async summarize(video: VideoItem, settings: PluginSettings, now: number): Promise<void> {
    const tr = t(settings.language);
    let hasCalledModel = false;
    try {
      const folder = resolveChannelSaveFolderPath(
        settings.monitoredChannels, video.channelId, settings.subscriptionSaveFolderPath
      );
      await this.deps.createService(folder).summarize(
        `https://www.youtube.com/watch?v=${video.videoId}`,
        resolveChannelSummaryLanguage(settings.monitoredChannels, video.channelId, settings.summaryLanguage),
        (stage) => {
          if (MODEL_STAGES.includes(stage)) hasCalledModel = true;
        },
        undefined,
        video.publishedAt
      );
      await this.deps.markSummarized(video.videoId);
      this.deps.notify(tr.noticeAutoSummarized(video.title));
    } catch (error) {
      // 모델을 부른 뒤의 실패는 다시 하면 비용이 또 들고, 입력 초과는 다시 해도 같으므로 바로 포기한다.
      // 자막이 아직 없거나 네트워크 오류 같은 나머지는 업로드 후 7일까지 알리지 않고 다음 날 점검 때 다시 시도한다.
      const isPermanent = hasCalledModel || error instanceof InputTooLongError;
      if (!isPermanent && now - Date.parse(video.publishedAt) < AUTO_SUMMARY_GIVE_UP_MS) return;
      await this.deps.markFailed(video.videoId);
      const reason = error instanceof Error ? error.message : tr.feedSummaryError;
      this.deps.notify(tr.noticeAutoSummaryFailed(video.title, reason));
    }
  }
}
