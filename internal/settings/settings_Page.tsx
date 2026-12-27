import type { ConfigData } from "@/internal/config/config_load";
import {
  I18N_SUPPORTED,
  type I18nLocale,
  type I18nMessages,
} from "@/internal/i18n/i18n_load";
import { icon_Sprite as IconSprite } from "@/internal/icon/icon_Sprite";
import { GlassCard } from "@/pkg/liquid-glass";
import { GlassSelect, type GlassSelectOption } from "@/pkg/liquid-glass/glass-select";

const SETTINGS_LOCALE_OPTIONS: GlassSelectOption[] = I18N_SUPPORTED.map((code) => ({
  value: code,
  label: {
    en: "English",
    "zh-CN": "简体中文",
    "zh-TW": "繁體中文",
    "ja-JP": "日本語",
  }[code],
}));

export interface SettingsPageProps {
  readonly config: ConfigData;
  readonly locale: I18nLocale;
  readonly messages: I18nMessages;
  readonly onLocaleChange: (locale: I18nLocale) => void;
}

/**
 * System settings view displaying runtime deployment configuration loaded from
 * `/config.json` and client language preferences.
 */
export function settings_Page({
  config,
  locale,
  messages,
  onLocaleChange,
}: SettingsPageProps) {
  return (
    <GlassCard
      tintAmount="default"
      className="console-surface-card rounded-[24px] p-6"
    >
      <div className="mb-5 flex items-center gap-3">
        <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl bg-[#0071e3]/10 text-[#0071e3] ring-1 ring-[#0071e3]/15">
          <IconSprite pack="solid" name="gear" size={20} />
        </div>
        <div>
          <h2 className="text-base font-semibold text-[#1d1d1f]">
            {messages.settingsTitle}
          </h2>
          <p className="mt-0.5 text-xs text-[#6e6e73]">
            {messages.settingsDescription}
          </p>
        </div>
      </div>

      <dl className="space-y-3">
        <div className="flex flex-col justify-between gap-1 rounded-2xl border border-black/[0.06] bg-black/[0.025] px-4 py-3 sm:flex-row sm:items-center">
          <dt className="text-xs font-medium text-[#6e6e73]">
            {messages.settingsSiteName}
          </dt>
          <dd className="text-sm font-medium text-[#1d1d1f]">{config.siteName}</dd>
        </div>

        <div className="flex flex-col justify-between gap-1 rounded-2xl border border-black/[0.06] bg-black/[0.025] px-4 py-3 sm:flex-row sm:items-center">
          <dt className="text-xs font-medium text-[#6e6e73]">
            {messages.settingsApiUrl}
          </dt>
          <dd className="truncate font-mono text-xs text-[#0071e3]">
            {config.apiUrl}
          </dd>
        </div>

        <div className="flex flex-col justify-between gap-2 rounded-2xl border border-black/[0.06] bg-black/[0.025] px-4 py-3 sm:flex-row sm:items-center">
          <dt className="text-xs font-medium text-[#6e6e73]">
            {messages.settingsLanguage}
          </dt>
          <dd>
            <GlassSelect
              label=""
              value={locale}
              onValueChange={(next) => {
                if (next) onLocaleChange(next as I18nLocale);
              }}
              options={SETTINGS_LOCALE_OPTIONS}
              tempo="quick"
              startIcon={
                <IconSprite
                  pack="solid"
                  name="globe"
                  size={13}
                  className="text-neutral-600"
                />
              }
              className="w-[140px] gap-0 [&_button]:h-9 [&_button]:border-black/10 [&_button]:bg-white/80 [&_button]:pr-3 [&_button]:pl-3.5 [&_button]:text-xs [&_button]:text-[#1d1d1f] [&_label]:hidden"
            />
          </dd>
        </div>
      </dl>
    </GlassCard>
  );
}
