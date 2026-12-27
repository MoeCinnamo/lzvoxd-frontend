export type I18nLocale = "en" | "zh-CN" | "zh-TW" | "ja-JP";

export interface I18nMessages {
  readonly pageTitle: string;
  readonly subtitle: string;
  readonly usernameLabel: string;
  readonly usernamePlaceholder: string;
  readonly usernameClear: string;
  readonly passwordLabel: string;
  readonly passwordPlaceholder: string;
  readonly passwordClear: string;
  readonly showPassword: string;
  readonly hidePassword: string;
  readonly rememberMe: string;
  readonly submit: string;
  readonly pending: string;
  readonly success: string;
  readonly retry: string;
  readonly successTitle: string;
  readonly welcomeBack: string;
  readonly backToLogin: string;
  readonly errUsernameRequired: string;
  readonly errPasswordRequired: string;
  readonly errLoginFailed: string;
  readonly languageName: string;
  readonly switchLanguage: string;
  readonly consoleSubtitle: string;
  readonly consoleNavLabel: string;
  readonly consoleBack: string;
  readonly sidebarCollapse: string;
  readonly sidebarExpand: string;
  readonly navAgents: string;
  readonly navUsers: string;
  readonly navSettings: string;
  readonly logout: string;
  readonly agentsTitle: string;
  readonly agentsDescription: string;
  readonly agentsRefresh: string;
  readonly agentsNamePlaceholder: string;
  readonly agentsNameRequired: string;
  readonly agentsAdd: string;
  readonly agentsAdding: string;
  readonly agentsLoading: string;
  readonly agentsEmpty: string;
  readonly agentsDeleteAria: string;
  readonly agentsLoadFailed: string;
  readonly agentsAddFailed: string;
  readonly agentsDeleteFailed: string;
  readonly usersTitle: string;
  readonly usersDescription: string;
  readonly settingsTitle: string;
  readonly settingsDescription: string;
  readonly settingsSiteName: string;
  readonly settingsApiUrl: string;
  readonly settingsLanguage: string;
}

export const I18N_SUPPORTED: readonly I18nLocale[] = [
  "en",
  "zh-CN",
  "zh-TW",
  "ja-JP",
];

const I18N_STORAGE_KEY = "lzvoxd_locale";

/**
 * Dynamic importers keep each locale JSON in its own lazy chunk so only the
 * active language is fetched at runtime.
 */
const I18N_LOADERS: Record<I18nLocale, () => Promise<{ default: I18nMessages }>> = {
  en: () => import("@/i18n/en.json"),
  "zh-CN": () => import("@/i18n/zh-CN.json"),
  "zh-TW": () => import("@/i18n/zh-TW.json"),
  "ja-JP": () => import("@/i18n/ja-JP.json"),
};

/**
 * Maps a BCP-47 language tag (e.g. "zh-Hant-HK", "ja", "en-US") to a supported locale.
 */
function i18n_matchTag(tag: string): I18nLocale | null {
  const lower = tag.toLowerCase();
  if (lower.startsWith("zh")) {
    if (
      lower.includes("hant") ||
      lower.includes("-tw") ||
      lower.includes("-hk") ||
      lower.includes("-mo")
    ) {
      return "zh-TW";
    }
    return "zh-CN";
  }
  if (lower.startsWith("ja")) {
    return "ja-JP";
  }
  if (lower.startsWith("en")) {
    return "en";
  }
  return null;
}

/**
 * Detects the initial locale from localStorage (if previously selected) or the
 * browser's preferred languages, defaulting to "en".
 *
 * @returns Supported I18nLocale code.
 */
export function i18n_DetectLocale(): I18nLocale {
  try {
    const saved = window.localStorage.getItem(I18N_STORAGE_KEY);
    if (saved && I18N_SUPPORTED.includes(saved as I18nLocale)) {
      return saved as I18nLocale;
    }
  } catch {
    // Ignore storage access errors in restricted environments.
  }

  const candidates = navigator.languages?.length
    ? navigator.languages
    : [navigator.language];
  for (const tag of candidates) {
    const matched = i18n_matchTag(tag);
    if (matched) return matched;
  }
  return "en";
}

/**
 * Persists the user's chosen locale in localStorage.
 */
export function i18n_SaveLocale(locale: I18nLocale): void {
  try {
    window.localStorage.setItem(I18N_STORAGE_KEY, locale);
  } catch {
    // Ignore storage quota or privacy-mode errors.
  }
}

/**
 * Dynamically loads translation messages for the specified locale.
 * Falls back to "en" if loading fails.
 *
 * @param locale Target locale code.
 * @returns Loaded I18nMessages dictionary.
 */
export async function i18n_Load(locale: I18nLocale): Promise<I18nMessages> {
  try {
    const mod = await I18N_LOADERS[locale]();
    console.info(`[INFO] Loaded locale "${locale}"`);
    return mod.default;
  } catch (err) {
    const message = err instanceof Error ? err.message : String(err);
    console.warn(`[WARN] Failed to load locale "${locale}" (${message}); falling back to en`);
    const mod = await I18N_LOADERS.en();
    return mod.default;
  }
}

/**
 * Replaces `{key}` placeholders in a translation template string.
 *
 * @param template Translation string containing optional `{key}` tokens.
 * @param vars Key/value map of substitutions.
 * @returns Formatted string.
 */
export function i18n_Format(
  template: string,
  vars: Record<string, string>,
): string {
  return template.replace(/\{(\w+)\}/g, (_match, key: string) => vars[key] ?? "");
}
