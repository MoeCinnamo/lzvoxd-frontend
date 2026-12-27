import {
  useEffect,
  useMemo,
  useState,
  type PointerEvent,
  type ReactNode,
} from "react";
import type { ConfigData } from "@/internal/config/config_load";
import {
  I18N_SUPPORTED,
  type I18nLocale,
  type I18nMessages,
} from "@/internal/i18n/i18n_load";
import { icon_Sprite as IconSprite } from "@/internal/icon/icon_Sprite";
import type { IconSolidName } from "@/internal/icon/icon_manifest";
import type { RouterPath } from "@/internal/router/router_hash";
import { GlassButton, GlassCard, GlassLens } from "@/pkg/liquid-glass";
import {
  GlassMenu,
  GlassMenuContent,
  GlassMenuRadioGroup,
  GlassMenuRadioItem,
  GlassMenuTrigger,
} from "@/pkg/liquid-glass/glass-menu";

type ConsoleRoute = Exclude<RouterPath, "/login">;

interface ConsoleNavItem {
  readonly path: ConsoleRoute;
  readonly label: string;
  readonly icon: IconSolidName;
}

const CONSOLE_LOCALE_OPTIONS: readonly { value: I18nLocale; label: string }[] =
  I18N_SUPPORTED.map((code) => ({
    value: code,
    label: {
      en: "English",
      "zh-CN": "简体中文",
      "zh-TW": "繁體中文",
      "ja-JP": "日本語",
    }[code],
  }));

function console_followPointer(event: PointerEvent<HTMLElement>): void {
  const el = event.currentTarget;
  const rect = el.getBoundingClientRect();
  if (rect.width === 0 || rect.height === 0) return;
  const px = (event.clientX - rect.left) / rect.width - 0.5;
  const py = (event.clientY - rect.top) / rect.height - 0.5;
  el.style.setProperty("--mx", `${(px * 6).toFixed(2)}px`);
  el.style.setProperty("--my", `${(py * 4).toFixed(2)}px`);
}

function console_resetPointer(event: PointerEvent<HTMLElement>): void {
  const el = event.currentTarget;
  el.style.setProperty("--mx", "0px");
  el.style.setProperty("--my", "0px");
}

interface ConsoleSidebarNavProps {
  readonly items: readonly ConsoleNavItem[];
  readonly activeRoute: ConsoleRoute;
  readonly ariaLabel: string;
  readonly onSelect: (path: ConsoleRoute) => void;
}

/**
 * Vertical sidebar navigation powered by Liquid Glass UI's `GlassLens`
 * (the same frosted refractive tab-bar lens optics and spring physics as
 * GlassTabBar).
 *
 * - Hovering gently nudges only the hovered option toward the pointer without
 *   moving the active selection pill to another tab.
 * - Pressing and dragging lifts/magnifies the `GlassLens` along the vertical
 *   axis; releasing past 50% switches the active route cleanly.
 */
function console_SidebarNav({
  items,
  activeRoute,
  ariaLabel,
  onSelect,
}: ConsoleSidebarNavProps) {
  return (
    <div
      role="tablist"
      aria-orientation="vertical"
      aria-label={ariaLabel}
      data-glass-host=""
      data-glass-tone="light"
      className="relative isolate flex flex-col gap-1.5 rounded-2xl p-1 select-none"
    >
      <GlassLens value={activeRoute} orientation="vertical" surface="frosted" />

      {items.map((item) => {
        const isActive = item.path === activeRoute;
        return (
          <button
            key={item.path}
            type="button"
            role="tab"
            aria-selected={isActive}
            onClick={() => onSelect(item.path)}
            onPointerMove={(e) => {
              if (e.buttons === 0) console_followPointer(e);
            }}
            onPointerDown={console_resetPointer}
            onPointerLeave={console_resetPointer}
            className={`login-follow-swell relative flex h-11 w-full cursor-pointer items-center gap-3 rounded-full px-4 text-left text-sm font-medium outline-none transition-colors duration-200 focus-visible:ring-2 focus-visible:ring-[#0071e3]/50 ${
              isActive
                ? "text-[#0071e3]"
                : "text-neutral-600 hover:bg-black/[0.03] hover:text-neutral-900"
            }`}
          >
            {isActive && (
              <span
                aria-hidden="true"
                data-glass-highlight=""
                className="pointer-events-none absolute inset-0 rounded-full bg-black/[0.065] ring-1 ring-black/[0.05] ring-inset"
              />
            )}
            <IconSprite
              pack="solid"
              name={item.icon}
              size={16}
              className="relative z-10"
            />
            <span className="relative z-10 truncate">{item.label}</span>
          </button>
        );
      })}
    </div>
  );
}

const SidebarNav = console_SidebarNav;

export interface ConsoleLayoutProps {
  readonly config: ConfigData;
  readonly username: string;
  readonly activeRoute: ConsoleRoute;
  readonly locale: I18nLocale;
  readonly messages: I18nMessages;
  readonly onNavigate: (path: ConsoleRoute) => void;
  readonly onLocaleChange: (locale: I18nLocale) => void;
  readonly onLogout: () => void;
  readonly children: ReactNode;
}

/**
 * Console application shell featuring a left rounded-rectangle Liquid Glass
 * sidebar (site name + Tab Bar motion nav with hover-follow) and a right column
 * with a top bar and scrollable content area.
 */
export function console_Layout({
  username,
  activeRoute,
  locale,
  messages,
  onNavigate,
  onLocaleChange,
  onLogout,
  children,
}: ConsoleLayoutProps) {
  const [sidebarCollapsed, setSidebarCollapsed] = useState(false);
  const [sidebarMounted, setSidebarMounted] = useState(true);
  const [sidebarOpen, setSidebarOpen] = useState(true);

  useEffect(() => {
    if (!sidebarCollapsed) {
      setSidebarMounted(true);
      let raf2 = 0;
      const raf1 = window.requestAnimationFrame(() => {
        raf2 = window.requestAnimationFrame(() => {
          setSidebarOpen(true);
        });
      });
      return () => {
        window.cancelAnimationFrame(raf1);
        if (raf2) window.cancelAnimationFrame(raf2);
      };
    }
    setSidebarOpen(false);
    const timer = window.setTimeout(() => {
      setSidebarMounted(false);
    }, 300);
    return () => {
      window.clearTimeout(timer);
    };
  }, [sidebarCollapsed]);

  const navItems: readonly ConsoleNavItem[] = useMemo(
    () => [
      { path: "/agents", label: messages.navAgents, icon: "robot" },
      { path: "/users", label: messages.navUsers, icon: "users" },
      { path: "/settings", label: messages.navSettings, icon: "gear" },
    ],
    [messages.navAgents, messages.navSettings, messages.navUsers],
  );

  return (
    <div className="fixed inset-0 flex h-screen w-screen gap-4 overflow-hidden bg-[#f5f5f7] p-4 text-[#1d1d1f] sm:gap-5 sm:p-5">
      <div className="console-backdrop" aria-hidden="true" />

      {/* Floating top-left controls mounted only after sidebar finishes collapsing */}
      {sidebarCollapsed && !sidebarMounted && (
        <div className="fixed top-4 left-4 z-30 hidden items-center gap-2.5 sm:top-5 sm:left-5 md:flex">
          <div
            onPointerMove={console_followPointer}
            onPointerLeave={console_resetPointer}
            className="login-follow-swell"
          >
            <GlassButton
              type="button"
              size="sm"
              material="clear"
              tempo="quick"
              onClick={() => window.history.back()}
              aria-label={messages.consoleBack}
              title={messages.consoleBack}
              icon={<IconSprite pack="solid" name="arrow-left" size={16} />}
              className="console-glass-field h-10 w-10 rounded-full !px-0 text-[#1d1d1f]"
            />
          </div>
          <div
            onPointerMove={console_followPointer}
            onPointerLeave={console_resetPointer}
            className="login-follow-swell"
          >
            <GlassButton
              type="button"
              size="sm"
              material="clear"
              tempo="quick"
              onClick={() => setSidebarCollapsed(false)}
              aria-label={messages.sidebarExpand}
              title={messages.sidebarExpand}
              icon={<IconSprite pack="solid" name="sidebar" size={17} />}
              className="console-glass-field h-10 w-10 rounded-full !px-0 text-[#1d1d1f]"
            />
          </div>
        </div>
      )}

      {/* Floating top-right language GlassMenu */}
      <div className="fixed top-4 right-4 z-30 sm:top-5 sm:right-5">
        <div
          onPointerMove={console_followPointer}
          onPointerLeave={console_resetPointer}
          className="login-follow-swell"
        >
          <GlassMenu tempo="quick" surface="frosted">
            <GlassMenuTrigger
              aria-label={messages.switchLanguage}
              title={messages.switchLanguage}
              className="console-glass-field !h-10 !w-10 !p-0 rounded-full text-[#1d1d1f]"
            >
              <IconSprite pack="solid" name="globe" size={16} />
            </GlassMenuTrigger>
            <GlassMenuContent
              align="end"
              sideOffset={10}
              className="min-w-40 bg-white/88 text-[#1d1d1f]"
            >
              <GlassMenuRadioGroup
                value={locale}
                onValueChange={(next) => {
                  if (next) onLocaleChange(next as I18nLocale);
                }}
              >
                {CONSOLE_LOCALE_OPTIONS.map((option) => (
                  <GlassMenuRadioItem
                    key={option.value}
                    value={option.value}
                    onPointerMove={console_followPointer}
                    onPointerLeave={console_resetPointer}
                    className="login-follow-swell text-sm text-[#1d1d1f]"
                  >
                    {option.label}
                  </GlassMenuRadioItem>
                ))}
              </GlassMenuRadioGroup>
            </GlassMenuContent>
          </GlassMenu>
        </div>
      </div>

      {/* Left rounded-rectangle sidebar with smooth collapse/expand transition */}
      {sidebarMounted && (
        <aside
          aria-hidden={!sidebarOpen}
          className={`relative z-10 hidden h-full shrink-0 transition-[width,margin,opacity,transform] duration-300 ease-[cubic-bezier(0.22,1,0.36,1)] motion-reduce:transition-none md:flex md:flex-col ${
            sidebarOpen
              ? "pointer-events-auto mr-0 w-60 translate-x-0 scale-100 opacity-100"
              : "pointer-events-none -mr-4 w-0 -translate-x-5 scale-[0.97] opacity-0 sm:-mr-5"
          }`}
        >
        <div className="h-full w-60 shrink-0">
          <GlassCard
            tintAmount="default"
            className="console-surface-card flex h-full flex-col overflow-visible rounded-[28px] px-5 py-4"
          >
            {/* Sidebar top controls: back button (left) & collapse button (right) */}
            <div className="mb-4 flex items-center justify-between gap-2">
              <div
                onPointerMove={console_followPointer}
                onPointerLeave={console_resetPointer}
                className="login-follow-swell"
              >
                <GlassButton
                  type="button"
                  size="sm"
                  material="clear"
                  tempo="quick"
                  onClick={() => window.history.back()}
                  aria-label={messages.consoleBack}
                  className="console-glass-field h-9 gap-1.5 rounded-full px-3.5 text-xs font-medium text-[#1d1d1f]"
                >
                  <IconSprite pack="solid" name="arrow-left" size={13} />
                  <span>{messages.consoleBack}</span>
                </GlassButton>
              </div>

              <div
                onPointerMove={console_followPointer}
                onPointerLeave={console_resetPointer}
                className="login-follow-swell shrink-0"
              >
                <GlassButton
                  type="button"
                  size="sm"
                  material="clear"
                  tempo="quick"
                  onClick={() => setSidebarCollapsed(true)}
                  aria-label={messages.sidebarCollapse}
                  icon={<IconSprite pack="solid" name="sidebar" size={17} />}
                  className="console-glass-field h-9 w-9 rounded-full !px-0 text-[#1d1d1f]"
                />
              </div>
            </div>

            {/* Tab Bar motion navigation */}
            <nav className="flex-1 overflow-visible">
              <SidebarNav
                items={navItems}
                activeRoute={activeRoute}
                ariaLabel={messages.consoleNavLabel}
                onSelect={onNavigate}
              />
            </nav>

            {/* Footer user summary capsule with embedded circular logout button */}
            <div
              onPointerMove={(e) => {
                if ((e.target as HTMLElement).closest("[data-logout-btn]")) {
                  console_resetPointer(e);
                  return;
                }
                console_followPointer(e);
              }}
              onPointerLeave={console_resetPointer}
              className="login-follow-swell console-glass-field mt-4 flex h-12 items-center gap-2 rounded-full border border-black/[0.06] bg-black/[0.03] pr-2 pl-2"
            >
              <GlassButton
                type="button"
                size="sm"
                material="clear"
                tempo="quick"
                className="flex h-8 min-w-0 flex-1 justify-start gap-2.5 rounded-full border-transparent bg-transparent px-1 text-[#1d1d1f] shadow-none hover:bg-black/[0.04]"
              >
                <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-[#0071e3]/12 text-[#0071e3] ring-1 ring-[#0071e3]/15">
                  <IconSprite pack="regular" name="user" size={13} />
                </span>
                <span className="min-w-0 flex-1 truncate text-left text-xs font-medium text-[#1d1d1f]">
                  {username}
                </span>
              </GlassButton>

              <div
                data-logout-btn=""
                onPointerEnter={(e) => {
                  const capsule = e.currentTarget.parentElement;
                  if (capsule) {
                    capsule.style.setProperty("--mx", "0px");
                    capsule.style.setProperty("--my", "0px");
                  }
                }}
                onPointerMove={(e) => {
                  e.stopPropagation();
                  console_followPointer(e);
                }}
                onPointerLeave={console_resetPointer}
                className="login-follow-swell shrink-0"
              >
                <GlassButton
                  type="button"
                  size="sm"
                  material="clear"
                  tempo="quick"
                  onClick={onLogout}
                  aria-label={messages.logout}
                  title={messages.logout}
                  icon={
                    <IconSprite
                      pack="solid"
                      name="right-from-bracket"
                      size={13}
                    />
                  }
                  className="console-glass-field h-8 w-8 rounded-full !px-0 text-[#1d1d1f]"
                />
              </div>
            </div>
          </GlassCard>
        </div>
        </aside>
      )}

      {/* Right full-height content area (no top bar) */}
      <div className="relative z-10 flex h-full min-h-0 min-w-0 flex-1 flex-col gap-3 overflow-hidden">
        {/* Compact mobile navigation */}
        <div className="shrink-0 pr-12 md:hidden">
          <GlassCard
            tintAmount="default"
            className="console-surface-card rounded-2xl p-1.5"
          >
            <div className="grid grid-cols-3 gap-1">
              {navItems.map((item) => {
                const active = item.path === activeRoute;
                return (
                  <button
                    key={item.path}
                    type="button"
                    onClick={() => onNavigate(item.path)}
                    className={`flex items-center justify-center gap-1.5 rounded-xl px-2 py-2 text-xs font-medium transition-colors ${
                      active
                        ? "bg-white text-[#0071e3] shadow-sm ring-1 ring-black/[0.06]"
                        : "text-neutral-600 hover:bg-black/[0.04] hover:text-neutral-900"
                    }`}
                  >
                    <IconSprite pack="solid" name={item.icon} size={13} />
                    <span className="truncate">{item.label}</span>
                  </button>
                );
              })}
            </div>
          </GlassCard>
        </div>

        {/* Scrollable content area with hidden scrollbars */}
        <main
          key={activeRoute}
          className="console-scroll-area console-enter console-enter-2 min-h-0 min-w-0 flex-1 overflow-y-auto overflow-x-hidden pt-12 pb-1 md:pt-14"
        >
          {children}
        </main>
      </div>
    </div>
  );
}
