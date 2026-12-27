import { useCallback, useEffect, useRef, useState, type FormEvent } from "react";
import {
  agents_Add,
  agents_Delete,
  agents_List,
  type AgentItem,
} from "@/internal/agents/agents_api";
import { i18n_Format, type I18nMessages } from "@/internal/i18n/i18n_load";
import { icon_Sprite as IconSprite } from "@/internal/icon/icon_Sprite";
import { GlassButton, GlassCard } from "@/pkg/liquid-glass";
import { GlassInput } from "@/pkg/liquid-glass/glass-input";

export interface AgentsPageProps {
  readonly apiUrl: string;
  readonly messages: I18nMessages;
  readonly onUnauthorized: () => void;
}

/**
 * Agents management page wired to `/api/agents/list`, `/api/agents/add`, and
 * `/api/agents/delete` using cookie-based authentication.
 */
export function agents_Page({
  apiUrl,
  messages,
  onUnauthorized,
}: AgentsPageProps) {
  const [agents, setAgents] = useState<readonly AgentItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [deletingId, setDeletingId] = useState<number | null>(null);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const nameRef = useRef<HTMLInputElement>(null);

  const agents_load = useCallback(async () => {
    setLoading(true);
    setErrorMessage(null);
    const result = await agents_List(apiUrl);
    if (result.unauthorized) {
      onUnauthorized();
      return;
    }
    if (!result.ok) {
      setErrorMessage(i18n_Format(messages.agentsLoadFailed, { error: result.message }));
      setLoading(false);
      return;
    }
    setAgents(result.agents);
    setLoading(false);
  }, [apiUrl, messages.agentsLoadFailed, onUnauthorized]);

  useEffect(() => {
    void agents_load();
  }, [agents_load]);

  const agents_handleAdd = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const rawName = nameRef.current?.value.trim() ?? "";
    if (!rawName) {
      setErrorMessage(messages.agentsNameRequired);
      return;
    }
    setSubmitting(true);
    setErrorMessage(null);
    const result = await agents_Add(apiUrl, rawName);
    setSubmitting(false);
    if (result.unauthorized) {
      onUnauthorized();
      return;
    }
    if (!result.ok) {
      setErrorMessage(i18n_Format(messages.agentsAddFailed, { error: result.message }));
      return;
    }
    if (nameRef.current) nameRef.current.value = "";
    await agents_load();
  };

  const agents_handleDelete = async (id: number) => {
    setDeletingId(id);
    setErrorMessage(null);
    const result = await agents_Delete(apiUrl, id);
    setDeletingId(null);
    if (result.unauthorized) {
      onUnauthorized();
      return;
    }
    if (!result.ok) {
      setErrorMessage(
        i18n_Format(messages.agentsDeleteFailed, { error: result.message }),
      );
      return;
    }
    await agents_load();
  };

  return (
    <div className="space-y-4">
      {/* Add agent & refresh toolbar */}
      <GlassCard
        tintAmount="default"
        className="console-surface-card rounded-[24px] p-5"
      >
        <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
          <div>
            <h2 className="text-base font-semibold text-[#1d1d1f]">
              {messages.agentsTitle}
            </h2>
            <p className="mt-0.5 text-xs text-[#6e6e73]">
              {messages.agentsDescription}
            </p>
          </div>
          <GlassButton
            type="button"
            size="sm"
            material="clear"
            tempo="quick"
            disabled={loading}
            onClick={() => void agents_load()}
            icon={
              <IconSprite
                pack="solid"
                name="rotate"
                size={13}
                className={loading ? "animate-spin" : undefined}
              />
            }
            className="console-glass-field h-9 px-3.5 text-xs font-medium text-[#1d1d1f]"
          >
            {messages.agentsRefresh}
          </GlassButton>
        </div>

        <form
          onSubmit={(e) => void agents_handleAdd(e)}
          className="flex flex-col gap-2.5 sm:flex-row sm:items-center"
        >
          <div className="min-w-0 flex-1">
            <GlassInput
              ref={nameRef}
              id="agent-name-input"
              name="agentName"
              type="text"
              size="md"
              placeholder={messages.agentsNamePlaceholder}
              aria-label={messages.agentsNamePlaceholder}
              clearable={false}
              swell
              start={
                <span className="text-neutral-500">
                  <IconSprite pack="solid" name="robot" size={14} />
                </span>
              }
              className="console-glass-field w-full"
            />
          </div>
          <GlassButton
            type="submit"
            size="md"
            material="tinted"
            disabled={submitting}
            icon={<IconSprite pack="solid" name="plus" size={13} />}
            className="shrink-0 bg-[#0071e3] px-4 text-sm font-medium text-white hover:bg-[#0077ed]"
          >
            {submitting ? messages.agentsAdding : messages.agentsAdd}
          </GlassButton>
        </form>

        {errorMessage && (
          <div
            role="alert"
            className="mt-3 flex items-center gap-2 rounded-2xl border border-rose-200 bg-rose-50 px-3.5 py-2.5 text-sm text-rose-700"
          >
            <IconSprite pack="solid" name="circle-exclamation" size={14} />
            <span>{errorMessage}</span>
          </div>
        )}
      </GlassCard>

      {/* Agents list */}
      <GlassCard
        tintAmount="default"
        className="console-surface-card rounded-[24px] p-5"
      >
        {loading ? (
          <div className="flex items-center justify-center gap-2.5 py-12 text-sm text-[#6e6e73]">
            <IconSprite
              pack="solid"
              name="spinner"
              size={16}
              className="animate-spin text-[#0071e3]"
            />
            <span>{messages.agentsLoading}</span>
          </div>
        ) : agents.length === 0 ? (
          <div className="flex flex-col items-center justify-center py-14 text-center">
            <div className="mb-3 flex h-12 w-12 items-center justify-center rounded-2xl bg-black/[0.04] text-neutral-500 ring-1 ring-black/[0.06]">
              <IconSprite pack="solid" name="robot" size={22} />
            </div>
            <p className="text-sm font-medium text-[#6e6e73]">
              {messages.agentsEmpty}
            </p>
          </div>
        ) : (
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3">
            {agents.map((agent) => (
              <div
                key={agent.id}
                className="flex items-center justify-between gap-3 rounded-2xl border border-black/[0.06] bg-black/[0.025] p-4 transition-colors hover:bg-black/[0.045]"
              >
                <div className="flex min-w-0 items-center gap-3">
                  <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-[#0071e3]/10 text-[#0071e3] ring-1 ring-[#0071e3]/15">
                    <IconSprite pack="solid" name="robot" size={18} />
                  </div>
                  <div className="min-w-0">
                    <div className="truncate text-sm font-semibold text-[#1d1d1f]">
                      {agent.name}
                    </div>
                    <div className="text-xs text-[#6e6e73]">
                      ID: {agent.id}
                    </div>
                  </div>
                </div>
                <GlassButton
                  type="button"
                  size="sm"
                  material="clear"
                  tempo="quick"
                  disabled={deletingId === agent.id}
                  onClick={() => void agents_handleDelete(agent.id)}
                  aria-label={i18n_Format(messages.agentsDeleteAria, {
                    name: agent.name,
                  })}
                  icon={
                    <IconSprite
                      pack="solid"
                      name={deletingId === agent.id ? "spinner" : "trash"}
                      size={13}
                      className={
                        deletingId === agent.id
                          ? "animate-spin text-rose-500"
                          : "text-rose-500"
                      }
                    />
                  }
                  className="h-8 w-8 shrink-0 !px-0 border-black/[0.08] bg-white/80 hover:bg-rose-50"
                />
              </div>
            ))}
          </div>
        )}
      </GlassCard>
    </div>
  );
}
