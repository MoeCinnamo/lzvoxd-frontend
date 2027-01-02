import { lazy, Suspense, useCallback, useEffect, useState, useTransition } from "react";
import { auth_GetSession, auth_Logout, type AuthSession } from "@/internal/auth/auth_api";
import { CONFIG_DEFAULT, config_Load, type ConfigData } from "@/internal/config/config_load";
import {
  i18n_DetectLocale,
  i18n_Format,
  i18n_Load,
  i18n_SaveLocale,
  type I18nLocale,
  type I18nMessages,
} from "@/internal/i18n/i18n_load";
import {
  router_Navigate,
  router_NormalizePath,
  type RouterPath,
} from "@/internal/router/router_hash";
import { GlassSurfaceProvider } from "@/pkg/liquid-glass";

const LazyLoginPage = lazy(() =>
  import("@/internal/login/login_Page").then((mod) => ({
    default: mod.login_Page,
  })),
);

const LazyConsoleLayout = lazy(() =>
  import("@/internal/console/console_Layout").then((mod) => ({
    default: mod.console_Layout,
  })),
);

const LazyAgentsPage = lazy(() =>
  import("@/internal/agents/agents_Page").then((mod) => ({
    default: mod.agents_Page,
  })),
);

const LazyUsersPage = lazy(() =>
  import("@/internal/users/users_Page").then((mod) => ({
    default: mod.users_Page,
  })),
);

const LazySettingsPage = lazy(() =>
  import("@/internal/settings/settings_Page").then((mod) => ({
    default: mod.settings_Page,
  })),
);

/**
 * Root application shell. Loads runtime config.json and the active i18n locale
 * independently, enforces hash-based auth route guards (`#/login` when signed
 * out, `#/agents` by default when signed in), and lazy-loads page chunks.
 */
export function App() {
  const [config, setConfig] = useState<ConfigData>(CONFIG_DEFAULT);
  const [locale, setLocale] = useState<I18nLocale>(() => i18n_DetectLocale());
  const [messages, setMessages] = useState<I18nMessages | null>(null);
  const [session, setSession] = useState<AuthSession | null>(() => auth_GetSession());
  const [route, setRoute] = useState<RouterPath>(() =>
    router_NormalizePath(window.location.hash, auth_GetSession() !== null),
  );
  const [, startTransition] = useTransition();

  const isAuthenticated = session !== null;

  useEffect(() => {
    let active = true;
    void config_Load().then((loadedConfig) => {
      if (active) setConfig(loadedConfig);
    });
    return () => {
      active = false;
    };
  }, []);

  useEffect(() => {
    let active = true;
    void i18n_Load(locale).then((loadedMessages) => {
      if (!active) return;
      setMessages(loadedMessages);
      document.documentElement.lang = locale;
    });
    return () => {
      active = false;
    };
  }, [locale]);

  useEffect(() => {
    const syncRoute = () => {
      const normalized = router_NormalizePath(
        window.location.hash,
        isAuthenticated,
      );
      startTransition(() => {
        setRoute(normalized);
      });
      if (window.location.hash !== `#${normalized}`) {
        router_Navigate(normalized, true);
      }
    };
    syncRoute();
    window.addEventListener("hashchange", syncRoute);
    return () => {
      window.removeEventListener("hashchange", syncRoute);
    };
  }, [isAuthenticated, startTransition]);

  useEffect(() => {
    document.documentElement.dataset.routeSurface =
      route === "/login" || !session ? "login" : "console";
  }, [route, session]);

  useEffect(() => {
    if (!messages) return;
    if (route === "/login") {
      document.title = i18n_Format(messages.pageTitle, {
        siteName: config.siteName,
      });
      return;
    }
    const sectionTitle =
      route === "/users"
        ? messages.navUsers
        : route === "/settings"
          ? messages.navSettings
          : messages.navAgents;
    document.title = `${config.siteName} - ${sectionTitle}`;
  }, [config.siteName, messages, route]);

  const app_handleLocaleChange = useCallback(
    (nextLocale: I18nLocale) => {
      if (nextLocale === locale) return;
      i18n_SaveLocale(nextLocale);
      setLocale(nextLocale);
    },
    [locale],
  );

  const app_handleLoginSuccess = useCallback((username: string) => {
    const cached = auth_GetSession();
    setSession(
      cached ?? {
        username,
        expiresAt: "",
        remember: false,
      },
    );
    setRoute("/agents");
    router_Navigate("/agents", true);
  }, []);

  const app_handleLogout = useCallback(() => {
    auth_Logout();
    setSession(null);
    setRoute("/login");
    router_Navigate("/login", true);
  }, []);

  const app_handleNavigate = useCallback(
    (nextPath: Exclude<RouterPath, "/login">) => {
      startTransition(() => {
        setRoute(nextPath);
      });
      router_Navigate(nextPath);
    },
    [startTransition],
  );

  const fallbackBackdrop =
    route === "/login" || !session ? "login-backdrop" : "console-backdrop";

  if (!messages) {
    return <div className={fallbackBackdrop} aria-hidden="true" />;
  }

  return (
    <GlassSurfaceProvider surface="frosted">
      <Suspense fallback={<div className={fallbackBackdrop} aria-hidden="true" />}>
        {route === "/login" || !session ? (
          <LazyLoginPage
            config={config}
            locale={locale}
            messages={messages}
            onLocaleChange={app_handleLocaleChange}
            onLoginSuccess={app_handleLoginSuccess}
          />
        ) : (
          <LazyConsoleLayout
            config={config}
            username={session.username}
            activeRoute={route}
            locale={locale}
            messages={messages}
            onNavigate={app_handleNavigate}
            onLocaleChange={app_handleLocaleChange}
            onLogout={app_handleLogout}
          >
            <Suspense fallback={null}>
              {route === "/users" ? (
                <LazyUsersPage messages={messages} />
              ) : route === "/settings" ? (
                <LazySettingsPage
                  config={config}
                  locale={locale}
                  messages={messages}
                  onLocaleChange={app_handleLocaleChange}
                />
              ) : (
                <LazyAgentsPage
                  apiUrl={config.apiUrl}
                  messages={messages}
                  onUnauthorized={app_handleLogout}
                />
              )}
            </Suspense>
          </LazyConsoleLayout>
        )}
      </Suspense>
    </GlassSurfaceProvider>
  );
}
