// ============================================================
// 현황 패널의 자동 요약 줄
// 마지막 점검과 대기 영상 수는 설정 파일(data.json)에 남은 값이라,
// 설정을 동기화하면 다른 기기가 한 점검도 보인다.
// ============================================================

import type { Translations } from "../i18n";
import type { PluginSettings } from "../models/types";
import { AUTO_SUMMARY_CHECK_INTERVAL_MS } from "../services/AutoSummarizer";

/** 날짜와 시각을 사용자의 로캘 형식으로 짧게 보여준다 */
export const formatDateTime = (time: number): string =>
  new Date(time).toLocaleString(undefined, { dateStyle: "short", timeStyle: "short" });

/** [라벨, 값] 줄 목록. 자동 요약을 켠 채널이 없으면 비어 있다 */
export function autoSummaryInfoRows(
  settings: PluginSettings,
  isEnabledOnDevice: boolean,
  now: number,
  tr: Translations
): [string, string][] {
  const channelCount = settings.monitoredChannels.filter((channel) => channel.autoSummarizeSince).length;
  if (!channelCount) return [];
  const checkedAt = Date.parse(settings.autoSummaryCheckedAt);
  const hasChecked = !Number.isNaN(checkedAt);
  const rows: [string, string][] = [
    [tr.infoAutoSummaryLabel, isEnabledOnDevice ? tr.infoAutoSummaryChannels(channelCount) : tr.infoAutoSummaryDeviceOff],
    [tr.infoAutoSummaryLastCheckLabel, hasChecked ? formatDateTime(checkedAt) : tr.infoAutoSummaryNever],
  ];
  if (isEnabledOnDevice) {
    // 타이머가 1시간마다 점검할 때가 됐는지 보므로, 하루가 지난 뒤 1시간 안에 점검한다.
    const nextAt = checkedAt + AUTO_SUMMARY_CHECK_INTERVAL_MS;
    const next = hasChecked && nextAt > now ? tr.infoAutoSummaryAfter(formatDateTime(nextAt)) : tr.infoAutoSummarySoon;
    rows.push([tr.infoAutoSummaryNextCheckLabel, next]);
  }
  if (hasChecked) rows.push([tr.infoAutoSummaryPendingLabel, String(settings.autoSummaryPendingCount)]);
  return rows;
}
