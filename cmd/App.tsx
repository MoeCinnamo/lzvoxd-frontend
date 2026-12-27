import { lazy, Suspense, useCallback, useEffect, useState } from "react";
import { CONFIG_DEFAULT, config_Load, type ConfigData } from "@/internal/config/config_load";
import {
  i18n_DetectLocale,
  i18n_Format,
  i18n_Load,
  i18n_SaveLocale,
  type I18nLocale,
  type I18nMessages,
} from "@/internal/i18n/i18n_load";
import { GlassSurfaceProvider } from "@/pkg/liquid-glass";

const LazyLoginPage = lazy(() =>
  import("@/internal/login/login_Page").then((mod) => ({
    default: mod.login_Page,
  })),
);

/**
 * Root application shell. Loads runtime config.json and the active i18n locale
 * concurrently via Promise.all, and lazy-loads the login page chunk.
 */
export function App() {
  const [config, setConfig] = useState<ConfigData>(CONFIG_DEFAULT);
  const [locale, setLocale] = useState<I18nLocale>(() => i18n_DetectLocale());
  const [messages, setMessages] = useState<I18nMessages | null>(null);

  useEffect(() => {
    let active = true;
    Promise.all([config_Load(), i18n_Load(locale)]).then(
      ([loadedConfig, loadedMessages]) => {
        if (!active) return;
        setConfig(loadedConfig);
        setMessages(loadedMessages);
        document.documentElement.lang = locale;
        document.title = i18n_Format(loadedMessages.pageTitle, {
          siteName: loadedConfig.siteName,
        });
      },
    );
    return () => {
      active = false;
    };
  }, [locale]);

  const app_handleLocaleChange = useCallback((nextLocale: I18nLocale) => {
    if (nextLocale === locale) return;
    i18n_SaveLocale(nextLocale);
    setLocale(nextLocale);
  }, [locale]);

  if (!messages) {
    return <div className="login-backdrop" aria-hidden="true" />;
  }

  return (
    <GlassSurfaceProvider surface="frosted">
      <Suspense fallback={<div className="login-backdrop" aria-hidden="true" />}>
        <LazyLoginPage
          config={config}
          locale={locale}
          messages={messages}
          onLocaleChange={app_handleLocaleChange}
        />
      </Suspense>
    </GlassSurfaceProvider>
  );
}
