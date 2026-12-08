// ============================================================
// 다국어(i18n) 타입: 지원 언어와 번역 키
// ============================================================

/** 지원 언어 타입 */
export type Language = "en" | "ko" | "ja";

/** 번역 키 인터페이스 */
export interface Translations {
  // 설정 탭 헤더
  settingsDescription: string;
  sponsorLabel: string;

  // 언어 설정
  languageLabel: string;
  toggleVisibilityAria: string;
  languageDesc: string;

  // AI 모델 설정
  summaryLanguageLabel: string;
  summaryLanguageDesc: string;
  providerLabel: string;
  providerDesc: string;
  modelLabel: string;
  modelDesc: string;
  modelManualOption: string;
  connectionTestLabel: string;
  connectionTestDesc: string;
  connectionTestButton: string;
  connectionTesting: string;
  connectionOk: string;
  connectionOkProfile: string;
  connectionOkBearer: string;
  connectionOkFallback: string;
  noticeBearerFallback: string;
  openNoteLink: string;
  commandOpenSidebar: string;
  commandSummarizeLink: string;
  commandCheckAutoSummary: string;
  noticeNoYouTubeLink: string;
  noticeSummaryBusy: string;
  noticeAutoSummaryNoChannels: string;
  noticeAutoSummaryChecking: string;
  noticeAutoSummaryChecked: (pendingCount: number) => string;
  noticeAutoSummaryRunning: string;
  infoProviderLabel: string;
  infoModelLabel: string;
  infoNotSet: string;
  infoFeedLabel: string;
  infoFeedReady: string;
  infoFeedNeedsKey: string;
  infoFeedNoChannels: string;
  infoChannelsLabel: string;
  infoGroupsLabel: string;
  infoAutoSummaryLabel: string;
  infoAutoSummaryChannels: (count: number) => string;
  infoAutoSummaryDeviceOff: string;
  infoAutoSummaryLastCheckLabel: string;
  infoAutoSummaryNever: string;
  infoAutoSummaryNextCheckLabel: string;
  infoAutoSummaryAfter: (time: string) => string;
  infoAutoSummarySoon: string;
  infoAutoSummaryPendingLabel: string;
  bulkCancelButton: string;
  bulkSkipped: (count: number) => string;
  bulkCancelled: (count: number) => string;
  modelListButton: string;
  modelListLoading: string;
  modelListLoaded: (count: number) => string;
  errorModelList: string;
  bedrockTokenLabel: string;
  bedrockTokenDesc: string;
  bedrockRegionLabel: string;
  bedrockRegionDesc: string;
  bedrockProfileLabel: string;
  bedrockProfileDesc: string;
  modelApiKeyLabel: string;
  modelApiKeyDesc: string;
  openaiBaseUrlLabel: string;
  openaiBaseUrlDesc: string;
  maxInputCharsLabel: string;
  maxInputCharsDesc: string;
  maxOutputTokensLabel: string;
  maxOutputTokensDesc: string;
  errorMissingModel: string;
  errorDesktopProfile: string;
  errorProfileRuntime: string;
  errorInvalidRegion: string;
  errorInvalidBaseUrl: string;
  errorInvalidLimits: string;
  errorNoCaptions: string;
  errorCaptionAccess: string;
  errorCaptionFormat: string;
  errorCaptionIncomplete: string;
  errorCaptionsTimeout: string;
  errorModelTimeout: string;
  errorModelTruncated: string;
  errorModelEmpty: string;
  errorModelBlocked: string;
  errorSummaryFormat: string;
  errorInputTooLong: string;
  errorModelRequest: string;
  errorProfileCredentials: string;

  // 저장 폴더
  saveFolderLabel: string;
  saveFolderDesc: string;

  // 사이드바 뷰
  sidebarTitle: string;
  urlPlaceholder: string;
  summarizeButton: string;
  summarizingButton: string;

  // 진행 단계
  stageValidating: string;
  stagePending: string;
  stageExtracting: string;
  stageTranslating: string;
  stageSummarizing: string;
  stageCreatingNote: string;
  stageComplete: string;

  // 오류/알림 메시지
  errorEmptyUrl: string;
  errorInvalidUrl: string;
  errorNotInitialized: string;
  errorSummarizeFailed: string;
  errorMissingApiKey: string;
  noticeSummaryComplete: string;

  // 구독 피드 설정
  youtubeDataApiKeyLabel: string;
  youtubeDataApiKeyDesc: string;
  addChannelLabel: string;
  addChannelDesc: string;
  addChannelButton: string;
  addingChannel: string;
  removeChannelButton: string;
  subscriptionChannelsLabel: string;
  subscriptionSaveFolderLabel: string;
  subscriptionSaveFolderDesc: string;
  subscriptionSectionHeader: string;
  errorChannelNotFound: string;

  // 사이드바 탭
  tabUrlSummary: string;
  tabSubscriptionFeed: string;

  // 피드 뷰
  feedRefreshButton: string;
  feedLoading: string;
  feedEmpty: string;
  feedNoChannels: string;
  feedSummarizeButton: string;
  feedSummarizing: string;
  feedSummarized: string;
  feedSummaryError: string;

  // 구독 피드 오류 메시지
  errorInvalidYoutubeDataApiKey: string;
  errorNetworkConnection: string;
  errorFetchSubscriptions: string;

  // 채널별 저장 폴더
  channelSaveFolderLabel: string;
  channelSaveFolderDesc: string;
  channelSummaryLanguageLabel: string;
  channelSummaryLanguageDesc: string;
  channelSummaryLanguageDefault: string;
  channelSaveFolderDefault: string;

  // 채널당 영상 개수 설정
  videosPerChannelLabel: string;
  videosPerChannelDesc: string;

  // 스크립트 직접 입력
  scriptLabel: string;
  scriptPlaceholder: string;
  scriptHint: string;

  // 벌크(여러 URL) 입력
  bulkLabel: string;
  bulkPlaceholder: string;
  bulkHint: string;
  bulkButton: string;
  bulkProgress: (done: number, total: number) => string;
  bulkDone: (ok: number, fail: number) => string;

  // 채널 그룹
  channelGroupLabel: string;
  channelGroupDesc: string;
  feedUngrouped: string;

  // 피드 페이지네이션
  feedShowMore: string;

  // 채널 자동 요약
  channelAutoSummaryLabel: string;
  channelAutoSummaryDesc: string;
  noticeAutoSummarized: (title: string) => string;
  noticeAutoSummaryFailed: (title: string, reason: string) => string;
  autoSummaryDeviceLabel: string;
  autoSummaryDeviceDesc: string;
}
