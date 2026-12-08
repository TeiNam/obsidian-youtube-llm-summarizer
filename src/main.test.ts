// ============================================================
// YouTubeSummarizerPlugin 단위 테스트
// 로컬 요약 설정과 구독 데이터 보존 검증
// ============================================================

import { describe, it, expect, vi, beforeEach, afterEach } from "vitest";
import { debounce, getLanguage, Notice } from "obsidian";
import YouTubeSummarizerPlugin from "./main";
import { AutoSummarizer } from "./services/AutoSummarizer";
import { DEFAULT_SETTINGS } from "./models/types";
import { SidebarView, VIEW_TYPE_YOUTUBE_SUMMARIZER } from "./views/SidebarView";
import { t } from "./i18n";

// obsidian 모듈 모킹
vi.mock("obsidian");

/** 메모리에만 저장하는 비밀 저장소 */
function createSecretStorage() {
  const secrets = new Map<string, string>();
  return {
    setSecret: (id: string, secret: string) => { secrets.set(id, secret); },
    getSecret: (id: string) => secrets.get(id) ?? null,
    listSecrets: () => [...secrets.keys()],
  };
}

// App 모킹 헬퍼
function createMockApp() {
  const localStorage = new Map<string, unknown>();
  return {
    // 기기별(동기화되지 않는) 저장소
    loadLocalStorage: vi.fn((key: string) => localStorage.get(key) ?? null),
    saveLocalStorage: vi.fn((key: string, value: unknown) => { localStorage.set(key, value); }),
    vault: {
      create: vi.fn(),
      createFolder: vi.fn(),
      getAbstractFileByPath: vi.fn().mockReturnValue(null),
      getMarkdownFiles: vi.fn().mockReturnValue([]),
    },
    metadataCache: {
      getFileCache: vi.fn().mockReturnValue(null),
      // 이벤트 참조로 이름과 핸들러를 돌려줘 테스트에서 이벤트를 흉내 낼 수 있게 한다.
      on: vi.fn((name: string, callback: (...args: unknown[]) => void) => ({ name, callback })),
      offref: vi.fn(),
    },
    workspace: {
      getLeavesOfType: vi.fn().mockReturnValue([]),
      getRightLeaf: vi.fn().mockReturnValue(null),
      revealLeaf: vi.fn(),
      getLeaf: vi.fn(),
      onLayoutReady: vi.fn(),
    },
    secretStorage: createSecretStorage(),
  } as any;
}

const SUMMARY_NOTE = { tags: ["youtube-summary"], url: "https://www.youtube.com/watch?v=dQw4w9WgXcQ" };

describe("YouTubeSummarizerPlugin", () => {
  let plugin: YouTubeSummarizerPlugin;

  /** onload가 메타데이터 캐시에 등록한 이벤트 핸들러 */
  const metadataHandler = (name: string) =>
    vi.mocked(plugin.app.metadataCache.on).mock.calls.find(([event]) => event === name)![1] as (...args: unknown[]) => void;
  /** onload가 등록한 레이아웃 준비 콜백을 실행한다 */
  const layoutReady = (): void => {
    vi.mocked(plugin.app.workspace.onLayoutReady).mock.calls[0][0]();
  };
  /** 볼트의 노트와 프론트매터를 정한다 */
  const setNotes = (notes: Record<string, unknown>) => {
    const files = Object.keys(notes).map((path) => ({ path }));
    plugin.app.vault.getMarkdownFiles = vi.fn().mockReturnValue(files);
    plugin.app.metadataCache.getFileCache = vi.fn((file: { path: string }) => ({ frontmatter: notes[file.path] })) as never;
    return files;
  };

  beforeEach(() => {
    // @ts-expect-error - 테스트 환경에서 인자 없이 생성
    plugin = new YouTubeSummarizerPlugin();
    plugin.app = createMockApp();
    // 노드 환경에는 window가 없다. 자동 요약 점검 타이머 등록만 확인한다.
    vi.stubGlobal("window", {
      setInterval: vi.fn().mockReturnValue(7),
      setTimeout: vi.fn().mockReturnValue(8),
      clearTimeout: vi.fn(),
    });
    // 자동 목의 debounce는 undefined를 돌려주므로, 기다리지 않고 바로 부르게 한다.
    vi.mocked(debounce).mockImplementation(((callback: () => void) => callback) as never);
    // 자동 목은 undefined를 돌려주므로, 앱 언어를 navigator.language로 흉내 낸다.
    vi.mocked(getLanguage).mockImplementation(() => globalThis.navigator?.language ?? "en");
  });

  it("인스턴스가 정상적으로 생성된다", () => {
    expect(plugin).toBeDefined();
    expect(plugin).toBeInstanceOf(YouTubeSummarizerPlugin);
  });

  describe("loadSettings", () => {
    it("저장된 데이터가 없으면 기본 설정을 사용한다", async () => {
      vi.spyOn(plugin, "loadData").mockResolvedValue(null);
      await plugin.loadSettings();
      expect(plugin.settings).toEqual(DEFAULT_SETTINGS);
    });

    it("저장된 데이터가 있으면 기본값과 병합한다", async () => {
      const savedData = { apiKey: "saved-api-key" };
      vi.spyOn(plugin, "loadData").mockResolvedValue(savedData);
      await plugin.loadSettings();
      expect(plugin.settings.apiKey).toBe("saved-api-key");
      expect(plugin.settings.bedrockBearerToken).toBe("");
      expect(plugin.settings.openaiApiKey).toBe("");
      expect(plugin.settings.saveFolderPath).toBe(DEFAULT_SETTINGS.saveFolderPath);
    });

    it("로컬 요약 기본값은 Bedrock Bearer이며 기존 AWS 액세스 키를 요구하지 않는다", async () => {
      vi.spyOn(plugin, "loadData").mockResolvedValue(null);
      await plugin.loadSettings();
      expect(plugin.settings.aiProvider).toBe("bedrock");
      expect(plugin.settings.bedrockProfile).toBe("");
      expect(plugin.settings.bedrockModelId).toBe(DEFAULT_SETTINGS.bedrockModelId);
      expect((plugin.settings as any).awsAccessKeyId).toBeUndefined();
      expect((plugin.settings as any).awsSecretAccessKey).toBeUndefined();
    });
  });

  describe("loadSettings - UI 언어 자동 감지", () => {
    afterEach(() => {
      vi.unstubAllGlobals();
    });

    it("첫 실행 시 시스템 언어가 한국어면 UI 언어를 ko로 초기화한다", async () => {
      vi.stubGlobal("navigator", { language: "ko-KR" });
      vi.spyOn(plugin, "loadData").mockResolvedValue(null);
      await plugin.loadSettings();
      expect(plugin.settings.language).toBe("ko");
    });

    it("첫 실행 시 시스템 언어가 지원하지 않는 언어면 en을 사용한다", async () => {
      vi.stubGlobal("navigator", { language: "fr-FR" });
      vi.spyOn(plugin, "loadData").mockResolvedValue(null);
      await plugin.loadSettings();
      expect(plugin.settings.language).toBe("en");
    });

    it("저장된 UI 언어는 시스템 언어와 무관하게 유지된다", async () => {
      vi.stubGlobal("navigator", { language: "ko-KR" });
      vi.spyOn(plugin, "loadData").mockResolvedValue({ language: "en" });
      await plugin.loadSettings();
      expect(plugin.settings.language).toBe("en");
    });
  });

  describe("saveSettings", () => {
    it("현재 설정을 saveData로 저장한다", async () => {
      const saveDataSpy = vi.spyOn(plugin, "saveData").mockResolvedValue(undefined);
      plugin.settings = { ...DEFAULT_SETTINGS, apiKey: "my-key" };
      await plugin.saveSettings();
      expect(saveDataSpy).toHaveBeenCalledWith(plugin.settings);
    });
  });

  describe("여러 PC 사이의 요약 완료 동기화", () => {
    it("볼트에 요약 노트가 있는 영상은 이 PC의 기록에 없어도 요약 완료로 보고, 그 노트를 찾는다", async () => {
      vi.spyOn(plugin, "loadData").mockResolvedValue({ summarizedVideoIds: ["local-video"] });
      const [otherPcNote] = setNotes({
        "other-pc.md": SUMMARY_NOTE,
        // 요약 노트가 아닌 메모에 유튜브 주소가 있어도 요약한 것으로 치지 않는다.
        "clipping.md": { tags: ["clip"], url: "https://www.youtube.com/watch?v=aaaaaaaaaaa" },
        "no-frontmatter.md": undefined,
      });
      await plugin.onload();
      layoutReady();

      expect(plugin.isVideoSummarized("local-video")).toBe(true);
      expect(plugin.isVideoSummarized("dQw4w9WgXcQ")).toBe(true);
      expect(plugin.getSummaryNote("dQw4w9WgXcQ")).toBe(otherPcNote);
      expect(plugin.isVideoSummarized("aaaaaaaaaaa")).toBe(false);
      // 노트에서 찾은 기록은 표시에만 쓰고 설정 파일에는 넣지 않는다.
      expect(plugin.settings.summarizedVideoIds).toEqual(["local-video"]);
    });

    it("요약 노트가 동기화되어 들어오거나 지워지면 색인을 고치고, 열린 화면을 다시 그린다", async () => {
      vi.spyOn(plugin, "loadData").mockResolvedValue(null);
      await plugin.onload();
      layoutReady();
      const refreshViews = vi.spyOn(plugin as unknown as { refreshViews(): void }, "refreshViews");
      const note = { path: "synced.md" };

      metadataHandler("changed")(note, "", { frontmatter: SUMMARY_NOTE });
      expect(plugin.isVideoSummarized("dQw4w9WgXcQ")).toBe(true);
      expect(refreshViews).toHaveBeenCalledOnce();
      // 요약 노트가 아닌 노트를 고칠 때는 다시 그리지 않는다.
      metadataHandler("changed")({ path: "memo.md" }, "", { frontmatter: {} });
      expect(refreshViews).toHaveBeenCalledOnce();

      metadataHandler("deleted")(note, null);
      expect(plugin.isVideoSummarized("dQw4w9WgXcQ")).toBe(false);
      expect(refreshViews).toHaveBeenCalledTimes(2);
    });

    it("시작 직후 메타데이터 캐시가 처음 다 채워지면 볼트를 한 번 더 훑는다", async () => {
      vi.spyOn(plugin, "loadData").mockResolvedValue(null);
      await plugin.onload();
      layoutReady();
      expect(plugin.isVideoSummarized("dQw4w9WgXcQ")).toBe(false);

      setNotes({ "indexed-late.md": SUMMARY_NOTE });
      metadataHandler("resolved")();
      expect(plugin.isVideoSummarized("dQw4w9WgXcQ")).toBe(true);
      // 이후의 resolved(파일이 바뀔 때마다 온다)에는 볼트를 다시 훑지 않는다.
      expect(plugin.app.metadataCache.offref).toHaveBeenCalledWith(expect.objectContaining({ name: "resolved" }));
    });

    it("동기화로 설정 파일이 바뀌면 다시 읽고, 이 PC와 다른 PC의 요약 완료 기록을 합쳐 저장한다", async () => {
      const loadData = vi.spyOn(plugin, "loadData").mockResolvedValue({
        summarizedVideoIds: ["local-video"], autoSummaryFailedVideoIds: ["local-failed"],
      });
      const saveData = vi.spyOn(plugin, "saveData");
      await plugin.loadSettings();

      loadData.mockResolvedValue({ summarizedVideoIds: ["other-pc-video"], videosPerChannel: 3 });
      await plugin.onExternalSettingsChange();

      expect(plugin.settings.videosPerChannel).toBe(3);
      expect(plugin.settings.summarizedVideoIds).toEqual(["other-pc-video", "local-video"]);
      // 자동 요약을 포기한 기록도 잃지 않는다.
      expect(plugin.settings.autoSummaryFailedVideoIds).toEqual(["local-failed"]);
      expect(vi.mocked(saveData).mock.calls.at(-1)![0]).toMatchObject({
        summarizedVideoIds: ["other-pc-video", "local-video"],
        autoSummaryFailedVideoIds: ["local-failed"],
      });
    });

    it("다른 PC의 기록이 이미 이 PC의 기록을 포함하면 다시 저장하지 않는다 (PC끼리 저장을 주고받는 것 방지)", async () => {
      const loadData = vi.spyOn(plugin, "loadData").mockResolvedValue({ summarizedVideoIds: ["a"] });
      const saveData = vi.spyOn(plugin, "saveData");
      await plugin.loadSettings();

      loadData.mockResolvedValue({ summarizedVideoIds: ["a", "b"] });
      await plugin.onExternalSettingsChange();

      expect(plugin.settings.summarizedVideoIds).toEqual(["a", "b"]);
      expect(saveData).not.toHaveBeenCalled();
    });
  });

  describe("onload", () => {
    it("설정 로드, 뷰 등록, 리본 아이콘, 설정 탭을 초기화한다", async () => {
      vi.spyOn(plugin, "loadData").mockResolvedValue(null);
      const registerViewSpy = vi.spyOn(plugin, "registerView");
      const addRibbonIconSpy = vi.spyOn(plugin, "addRibbonIcon");
      const addSettingTabSpy = vi.spyOn(plugin, "addSettingTab");
      const addCommandSpy = vi.spyOn(plugin, "addCommand");

      await plugin.onload();

      // 리본을 숨겨도 열 수 있도록 플러그인 ID 접두사와 기본 단축키 없는 명령을 등록한다.
      const commands = addCommandSpy.mock.calls.map(([command]) => command);
      expect(commands.map((command) => command.id)).toEqual(["open-sidebar", "summarize-link", "check-auto-summary-now"]);
      expect(commands.every((command) => command.hotkeys === undefined)).toBe(true);

      // 자동 요약: 다른 기기의 노트가 동기화될 시간을 두고 시작 5분 뒤, 이후 1시간마다 하루 한 번의 점검 때가 됐는지 확인한다.
      expect(plugin.app.workspace.onLayoutReady).toHaveBeenCalledOnce();
      expect(window.setInterval).toHaveBeenCalledWith(expect.any(Function), 60 * 60 * 1000);
      expect(plugin.registerInterval).toHaveBeenCalledWith(7);
      expect(window.setTimeout).not.toHaveBeenCalled();
      layoutReady();
      expect(window.setTimeout).toHaveBeenCalledWith(expect.any(Function), 5 * 60 * 1000);

      expect(plugin.settings).toEqual(DEFAULT_SETTINGS);
      expect(registerViewSpy).toHaveBeenCalledWith(
        VIEW_TYPE_YOUTUBE_SUMMARIZER,
        expect.any(Function)
      );
      expect(addRibbonIconSpy).toHaveBeenCalledWith(
        "youtube-play",
        "YouTube LLM Summarizer",
        expect.any(Function)
      );
      expect(addSettingTabSpy).toHaveBeenCalled();
    });
  });

  describe("이 기기에서 자동 요약 실행", () => {
    it("정한 적이 없으면 켜져 있고, 끄면 동기화되지 않는 기기별 저장소에 기록해 점검하지 않는다", async () => {
      const run = vi.spyOn(AutoSummarizer.prototype, "run").mockResolvedValue(true);
      vi.spyOn(plugin, "loadData").mockResolvedValue(null);
      await plugin.onload();
      const check = vi.mocked(window.setInterval).mock.calls[0][0] as () => void;

      expect(plugin.isAutoSummaryEnabledOnDevice()).toBe(true);
      check();
      expect(run).toHaveBeenCalledOnce();

      plugin.setAutoSummaryEnabledOnDevice(false);
      expect(plugin.app.saveLocalStorage).toHaveBeenCalledWith(expect.any(String), "off");
      expect(plugin.isAutoSummaryEnabledOnDevice()).toBe(false);
      check();
      expect(run).toHaveBeenCalledOnce();
      run.mockRestore();
    });
  });

  describe("명령", () => {
    afterEach(() => {
      vi.unstubAllGlobals();
    });

    /** onload가 등록한 명령의 콜백 */
    async function loadCommands() {
      vi.spyOn(plugin, "loadData").mockResolvedValue(null);
      const addCommand = vi.spyOn(plugin, "addCommand");
      await plugin.onload();
      return (id: string) => addCommand.mock.calls.find(([command]) => command.id === id)![0].callback!;
    }

    it("선택 영역 → 현재 노트 → 클립보드 순으로 처음 찾은 유튜브 링크를 사이드바에서 요약한다", async () => {
      const command = await loadCommands();
      const summarizeUrl = vi.fn();
      const view = Object.assign(Object.create(SidebarView.prototype) as SidebarView, { summarizeUrl });
      plugin.app.workspace.getLeavesOfType = vi.fn().mockReturnValue([{ view }]);
      const readText = vi.fn().mockResolvedValue("클립보드 https://youtu.be/aaaaaaaaaaa");
      vi.stubGlobal("navigator", { clipboard: { readText } });
      plugin.app.workspace.getActiveFile = vi.fn().mockReturnValue({ path: "메모.md" });
      plugin.app.vault.cachedRead = vi.fn().mockResolvedValue("노트 [영상](https://www.youtube.com/watch?v=bbbbbbbbbbb)");
      plugin.app.workspace.activeEditor = { editor: { getSelection: () => "선택 https://youtu.be/dQw4w9WgXcQ." } } as never;

      command("summarize-link")();
      // 문장 끝의 마침표는 주소에서 뗀다.
      await vi.waitFor(() => expect(summarizeUrl).toHaveBeenCalledWith("https://youtu.be/dQw4w9WgXcQ"));

      plugin.app.workspace.activeEditor = { editor: { getSelection: () => "" } } as never;
      command("summarize-link")();
      await vi.waitFor(() => expect(summarizeUrl).toHaveBeenLastCalledWith("https://www.youtube.com/watch?v=bbbbbbbbbbb"));
      expect(readText).not.toHaveBeenCalled();

      plugin.app.workspace.getActiveFile = vi.fn().mockReturnValue(null);
      command("summarize-link")();
      await vi.waitFor(() => expect(summarizeUrl).toHaveBeenLastCalledWith("https://youtu.be/aaaaaaaaaaa"));
    });

    it("유튜브 링크를 찾지 못하면 알리고 사이드바를 열지 않는다", async () => {
      const command = await loadCommands();
      // 클립보드를 읽을 권한이 없어도 멈추지 않는다.
      vi.stubGlobal("navigator", { clipboard: { readText: vi.fn().mockRejectedValue(new Error("denied")) } });
      plugin.app.workspace.getActiveFile = vi.fn().mockReturnValue(null);

      command("summarize-link")();
      await vi.waitFor(() => expect(Notice).toHaveBeenCalledWith(t(plugin.settings.language).noticeNoYouTubeLink));
      expect(plugin.app.workspace.revealLeaf).not.toHaveBeenCalled();
    });

    it("자동 요약 지금 점검: 돌릴 수 없으면 이유를 알리고, 아니면 하루 간격을 기다리지 않고 점검한다", async () => {
      const run = vi.spyOn(AutoSummarizer.prototype, "run").mockResolvedValue(true);
      const command = await loadCommands();
      const tr = t(plugin.settings.language);

      command("check-auto-summary-now")();
      await vi.waitFor(() => expect(Notice).toHaveBeenCalledWith(tr.noticeAutoSummaryNoChannels));
      expect(run).not.toHaveBeenCalled();

      plugin.settings = {
        ...plugin.settings,
        youtubeDataApiKey: "data-key",
        bedrockBearerToken: "token",
        autoSummaryPendingCount: 2,
        monitoredChannels: [{ channelId: "UC1", channelTitle: "UC1", thumbnailUrl: "", autoSummarizeSince: "2026-12-01T00:00:00Z" }],
      };
      command("check-auto-summary-now")();
      await vi.waitFor(() => expect(Notice).toHaveBeenCalledWith(tr.noticeAutoSummaryChecked(2)));
      expect(run).toHaveBeenCalledWith(true);
      run.mockRestore();
    });
  });

  describe("activateView", () => {
    it("기존 뷰가 없으면 우측 사이드바에 새 뷰를 생성한다", async () => {
      plugin.settings = { ...DEFAULT_SETTINGS };
      const mockLeaf = { setViewState: vi.fn().mockResolvedValue(undefined) };
      plugin.app.workspace.getLeavesOfType = vi.fn().mockReturnValue([]);
      plugin.app.workspace.getRightLeaf = vi.fn().mockReturnValue(mockLeaf);

      await plugin.activateView();

      expect(mockLeaf.setViewState).toHaveBeenCalledWith({
        type: VIEW_TYPE_YOUTUBE_SUMMARIZER,
        active: true,
      });
      expect(plugin.app.workspace.revealLeaf).toHaveBeenCalledWith(mockLeaf);
    });

    it("기존 뷰가 있으면 해당 뷰를 표시한다", async () => {
      plugin.settings = { ...DEFAULT_SETTINGS };
      const existingLeaf = {};
      plugin.app.workspace.getLeavesOfType = vi.fn().mockReturnValue([existingLeaf]);

      await plugin.activateView();

      expect(plugin.app.workspace.revealLeaf).toHaveBeenCalledWith(existingLeaf);
    });
  });

  describe("loadSettings - 구독 관련 기본값 병합", () => {
    it("저장된 데이터에 구독 관련 필드가 없으면 DEFAULT_SETTINGS의 기본값이 적용된다", async () => {
      // 구독 관련 필드가 전혀 없는 저장 데이터
      vi.spyOn(plugin, "loadData").mockResolvedValue({ apiKey: "some-key" });
      await plugin.loadSettings();

      // 구독 관련 기본값 검증
      expect(plugin.settings.youtubeDataApiKey).toBe(DEFAULT_SETTINGS.youtubeDataApiKey);
      expect(plugin.settings.monitoredChannels).toEqual(DEFAULT_SETTINGS.monitoredChannels);
      expect(plugin.settings.subscriptionSaveFolderPath).toBe(DEFAULT_SETTINGS.subscriptionSaveFolderPath);
      expect(plugin.settings.videosPerChannel).toBe(DEFAULT_SETTINGS.videosPerChannel);
    });

    it("저장된 구독 설정이 있으면 올바르게 병합된다", async () => {
      const savedData = {
        apiKey: "saved-api-key",
        youtubeDataApiKey: "saved-data-api-key",
        monitoredChannels: [
          { channelId: "UC123", channelTitle: "Test Channel", thumbnailUrl: "https://example.com/thumb.jpg" },
        ],
        subscriptionSaveFolderPath: "My Subscriptions",
        videosPerChannel: 5,
      };
      vi.spyOn(plugin, "loadData").mockResolvedValue(savedData);
      await plugin.loadSettings();

      // 저장된 구독 설정이 반영되는지 확인
      // 평문으로 저장돼 있던 키는 비밀 저장소로 옮기고 data.json에서는 지운다.
      expect(plugin.settings.youtubeDataApiKey).toBe("");
      expect(plugin.settings.youtubeDataApiKeySecret).toBe("youtube-llm-summarizer-youtube-data-key");
      expect(plugin.app.secretStorage.getSecret("youtube-llm-summarizer-youtube-data-key")).toBe("saved-data-api-key");
      expect(plugin.getResolvedSettings().youtubeDataApiKey).toBe("saved-data-api-key");
      expect(vi.mocked(plugin.saveData).mock.calls.at(-1)![0]).toMatchObject({ youtubeDataApiKey: "" });
      expect(plugin.settings.monitoredChannels).toEqual(savedData.monitoredChannels);
      expect(plugin.settings.subscriptionSaveFolderPath).toBe("My Subscriptions");
      expect(plugin.settings.videosPerChannel).toBe(5);
      // 기존 필드도 유지
      expect(plugin.settings.apiKey).toBe("saved-api-key");
      expect(plugin.settings.saveFolderPath).toBe(DEFAULT_SETTINGS.saveFolderPath);
    });

    it("기존 저장 데이터에 lastCheckedAt이 있어도 정상 동작한다", async () => {
      // 하위 호환성: 기존 lastCheckedAt 필드가 있는 저장 데이터
      const savedData = {
        apiKey: "old-key",
        lastCheckedAt: { UC123: "2024-01-01T00:00:00Z" },
      };
      vi.spyOn(plugin, "loadData").mockResolvedValue(savedData);
      await plugin.loadSettings();

      // videosPerChannel은 기본값이 적용되어야 함
      expect(plugin.settings.videosPerChannel).toBe(DEFAULT_SETTINGS.videosPerChannel);
      expect(plugin.settings.apiKey).toBe("old-key");
    });
  });

  describe("fetchChannelInfo", () => {
    it("fetchChannelInfo 메서드가 함수로 존재한다", () => {
      expect(typeof plugin.fetchChannelInfo).toBe("function");
    });
  });

  describe("onload - registerView 콜백 구독 의존성 주입", () => {
    it("registerView 콜백이 SidebarView를 반환하고 setDependencies를 3개 인자로 호출한다", async () => {
      vi.spyOn(plugin, "loadData").mockResolvedValue(null);

      // SidebarView.prototype.setDependencies를 미리 스파이
      const { SidebarView: ActualSidebarView } = await import("./views/SidebarView");
      const setDepsSpy = vi.fn();
      vi.spyOn(ActualSidebarView.prototype, "setDependencies").mockImplementation(setDepsSpy);

      // registerView 호출 시 콜백을 캡처
      let capturedViewCreator: ((leaf: any) => any) | null = null;
      vi.spyOn(plugin, "registerView").mockImplementation((_type: string, creator: any) => {
        capturedViewCreator = creator;
      });
      vi.spyOn(plugin, "addRibbonIcon").mockReturnValue({} as HTMLElement);
      vi.spyOn(plugin, "addSettingTab").mockImplementation(() => {});

      await plugin.onload();

      // registerView 콜백이 캡처되었는지 확인
      expect(capturedViewCreator).not.toBeNull();

      // 모킹된 leaf로 콜백 실행
      const mockLeaf = { app: plugin.app } as any;
      const view = capturedViewCreator!(mockLeaf);

      // SidebarView 인스턴스인지 확인
      expect(view).toBeInstanceOf(ActualSidebarView);

      // setDependencies가 3개 인자로 호출되었는지 확인
      expect(setDepsSpy).toHaveBeenCalledTimes(1);
      const callArgs = setDepsSpy.mock.calls[0];
      expect(callArgs).toHaveLength(3);

      // 첫 번째 인자: serviceFactory (함수)
      expect(typeof callArgs[0]).toBe("function");

      // 두 번째 인자: getSettings (함수)
      expect(typeof callArgs[1]).toBe("function");

      // 세 번째 인자: subscriptionDeps (subscriptionManager, app 포함 객체)
      expect(callArgs[2]).toBeDefined();
      expect(callArgs[2]).toHaveProperty("subscriptionManager");
      expect(callArgs[2]).toHaveProperty("app");
    });
  });

  describe("onunload", () => {
    it("오류 없이 실행된다", () => {
      expect(() => plugin.onunload()).not.toThrow();
    });
  });
});
