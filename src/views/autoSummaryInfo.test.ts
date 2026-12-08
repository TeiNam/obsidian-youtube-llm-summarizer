import { describe, it, expect } from "vitest";
import { t } from "../i18n";
import { DEFAULT_SETTINGS, PluginSettings } from "../models/types";
import { AUTO_SUMMARY_CHECK_INTERVAL_MS } from "../services/AutoSummarizer";
import { autoSummaryInfoRows, formatDateTime } from "./autoSummaryInfo";

const tr = t("ko");
const NOW = Date.parse("2026-12-08T12:00:00Z");
const HOUR = 60 * 60 * 1000;
const channel = (channelId: string, autoSummarizeSince?: string) =>
  ({ channelId, channelTitle: channelId, thumbnailUrl: "", autoSummarizeSince });
const settings = (overrides: Partial<PluginSettings>): PluginSettings => ({
  ...DEFAULT_SETTINGS,
  monitoredChannels: [channel("UC1", "2026-12-01T00:00:00Z"), channel("UC2", "2026-12-01T00:00:00Z"), channel("UC3")],
  ...overrides,
});

describe("autoSummaryInfoRows", () => {
  it("자동 요약을 켠 채널이 없으면 아무 줄도 없다", () => {
    expect(autoSummaryInfoRows(settings({ monitoredChannels: [channel("UC3")] }), true, NOW, tr)).toEqual([]);
  });

  it("아직 점검하지 않았으면 곧 점검한다고 보여주고 대기 영상 수는 뺀다", () => {
    expect(autoSummaryInfoRows(settings({}), true, NOW, tr)).toEqual([
      [tr.infoAutoSummaryLabel, tr.infoAutoSummaryChannels(2)],
      [tr.infoAutoSummaryLastCheckLabel, tr.infoAutoSummaryNever],
      [tr.infoAutoSummaryNextCheckLabel, tr.infoAutoSummarySoon],
    ]);
  });

  it("점검했으면 마지막 점검 시각, 하루 뒤의 다음 점검, 대기 영상 수를 보여준다", () => {
    const checkedAt = NOW - 2 * HOUR;
    const rows = autoSummaryInfoRows(
      settings({ autoSummaryCheckedAt: new Date(checkedAt).toISOString(), autoSummaryPendingCount: 3 }), true, NOW, tr
    );
    expect(rows).toEqual([
      [tr.infoAutoSummaryLabel, tr.infoAutoSummaryChannels(2)],
      [tr.infoAutoSummaryLastCheckLabel, formatDateTime(checkedAt)],
      [tr.infoAutoSummaryNextCheckLabel, tr.infoAutoSummaryAfter(formatDateTime(checkedAt + AUTO_SUMMARY_CHECK_INTERVAL_MS))],
      [tr.infoAutoSummaryPendingLabel, "3"],
    ]);
    // 점검한 지 하루가 지났으면 다음 타이머 때(1시간 안) 점검한다.
    const overdue = autoSummaryInfoRows(
      settings({ autoSummaryCheckedAt: new Date(NOW - 25 * HOUR).toISOString() }), true, NOW, tr
    );
    expect(overdue[2]).toEqual([tr.infoAutoSummaryNextCheckLabel, tr.infoAutoSummarySoon]);
  });

  it("이 기기에서 자동 요약을 끄면 꺼졌다고 보여주고 다음 점검은 뺀다", () => {
    const checkedAt = NOW - 2 * HOUR;
    const rows = autoSummaryInfoRows(settings({ autoSummaryCheckedAt: new Date(checkedAt).toISOString() }), false, NOW, tr);
    expect(rows.map(([label]) => label)).toEqual([
      tr.infoAutoSummaryLabel, tr.infoAutoSummaryLastCheckLabel, tr.infoAutoSummaryPendingLabel,
    ]);
    expect(rows[0][1]).toBe(tr.infoAutoSummaryDeviceOff);
  });
});
