import { TFile } from "obsidian";
import { t } from "../i18n";
import { PluginSettings, SummaryLanguage, SummaryStage, ProgressCallback } from "../models/types";
import { validateYouTubeUrl } from "../utils/YouTubeUrlValidator";
import { AiModelClient, getAiConfigurationError } from "./AiModelClient";
import { NoteCreator, needsShortTitle } from "./NoteCreator";
import { InputTooLongError, SummaryEngine } from "./SummaryEngine";
import { YouTubeCaptionClient } from "./YouTubeCaptionClient";

/** 자막 수집 → 필요한 경우 번역 → 장르별 요약 → 노트 저장. */
export class SummarizerService {
  constructor(
    private settings: PluginSettings,
    private noteCreator: NoteCreator,
    private captions = new YouTubeCaptionClient(settings.language),
    private model = new AiModelClient(settings)
  ) {}

  async summarize(
    videoUrl: string,
    targetLanguage: SummaryLanguage,
    onProgress: ProgressCallback,
    manualTranscript?: string,
    uploadDate?: string
  ): Promise<TFile> {
    onProgress(SummaryStage.VALIDATING);
    const validation = validateYouTubeUrl(videoUrl);
    if (!validation.videoId) throw new Error(t(this.settings.language).errorInvalidUrl);
    const error = getAiConfigurationError(this.settings);
    if (error) throw new Error(error);
    const transcript = manualTranscript?.trim() || undefined;
    if (transcript && transcript.length > this.settings.maxInputChars) {
      throw new InputTooLongError(t(this.settings.language).errorInputTooLong);
    }
    try {
      onProgress(SummaryStage.EXTRACTING);
      const video = await this.captions.getTranscript(validation.videoId, targetLanguage, transcript);
      const engine = new SummaryEngine(this.model, this.settings);
      // 파일명 한도를 넘는 제목만 모델에게 짧은 제목을 받는다
      const result = await engine.summarize(
        video.text, targetLanguage, onProgress, video.language,
        needsShortTitle(video.title) ? video.title : undefined
      );
      onProgress(SummaryStage.CREATING_NOTE);
      const file = await this.noteCreator.createNote(
        { videoTitle: video.title, videoUrl, channel: video.channel, language: targetLanguage, ...result },
        video.uploadDate || uploadDate
      );
      onProgress(SummaryStage.COMPLETE);
      return file;
    } finally {
      this.model.destroy();
    }
  }
}
