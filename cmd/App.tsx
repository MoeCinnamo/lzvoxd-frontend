import { useEffect, useState } from "react";
import { GlassSurfaceProvider } from "@/pkg/liquid-glass";
import { CONFIG_DEFAULT, config_Load, type ConfigData } from "@/internal/config/config_load";
import { login_Page as LoginPage } from "@/internal/login/login_Page";

/**
 * Root application shell. Loads runtime configuration from /config.json and
 * updates document.title before passing config explicitly to the login page.
 */
export function App() {
  const [config, setConfig] = useState<ConfigData>(CONFIG_DEFAULT);

  useEffect(() => {
    let active = true;
    config_Load().then((loaded) => {
      if (!active) return;
      setConfig(loaded);
      document.title = `${loaded.siteName} - 登录`;
    });
    return () => {
      active = false;
    };
  }, []);

  return (
    <GlassSurfaceProvider surface="frosted">
      <LoginPage config={config} />
    </GlassSurfaceProvider>
  );
}
