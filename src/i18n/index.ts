// ============================================================
// 다국어(i18n) 지원 모듈
// 영어(en)·한국어(ko)·일본어(ja)를 지원하며, 설정에서 언어를 변경할 수 있다
// 로컬 자막 요약과 모델 설정의 안내 문구
// ============================================================

import { getLanguage } from "obsidian";
import { en } from "./en";
import { ja } from "./ja";
import { ko } from "./ko";
import type { Language, Translations } from "./types";

export type { Language, Translations } from "./types";

/** 시스템 언어에서 지원 UI 언어를 감지한다 (첫 실행 초기값용) */
export function detectLanguage(): Language {
  const system = getLanguage();
  return system.startsWith("ko") ? "ko" : system.startsWith("ja") ? "ja" : "en";
}

/** 번역 맵 */
const translations: Record<Language, Translations> = { en, ko, ja };

/**
 * 지정된 언어의 번역 객체를 반환
 * @param lang - 언어 코드
 * @returns 번역 객체
 */
export function t(lang: Language): Translations {
  return translations[lang] ?? translations.en;
}
