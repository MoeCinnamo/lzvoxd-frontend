import type { I18nMessages } from "@/internal/i18n/i18n_load";
import { icon_Sprite as IconSprite } from "@/internal/icon/icon_Sprite";
import { GlassCard } from "@/pkg/liquid-glass";

export interface UsersPageProps {
  readonly messages: I18nMessages;
}

/**
 * Users and groups placeholder view. Backend CRUD endpoints are not yet
 * exposed in `docs/zh-CN/user-api.md`.
 */
export function users_Page({ messages }: UsersPageProps) {
  return (
    <GlassCard
      tintAmount="default"
      className="console-surface-card flex flex-col items-center justify-center rounded-[24px] px-6 py-16 text-center"
    >
      <div className="mb-4 flex h-14 w-14 items-center justify-center rounded-2xl bg-[#0071e3]/10 text-[#0071e3] ring-1 ring-[#0071e3]/15">
        <IconSprite pack="solid" name="users" size={26} />
      </div>
      <h2 className="text-lg font-semibold text-[#1d1d1f]">
        {messages.usersTitle}
      </h2>
      <p className="mt-2 max-w-md text-sm text-[#6e6e73]">
        {messages.usersDescription}
      </p>
    </GlassCard>
  );
}
