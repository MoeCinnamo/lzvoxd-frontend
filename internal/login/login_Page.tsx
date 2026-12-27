import { useCallback, useEffect, useMemo, useRef, useState, type FormEvent } from "react";
import { auth_Login } from "@/internal/auth/auth_api";
import type { ConfigData } from "@/internal/config/config_load";
import {
  I18N_SUPPORTED,
  i18n_Format,
  type I18nLocale,
  type I18nMessages,
} from "@/internal/i18n/i18n_load";
import { icon_Sprite as IconSprite } from "@/internal/icon/icon_Sprite";
import {
  GlassActionButton,
  GlassButton,
  GlassCard,
} from "@/pkg/liquid-glass";
import { Checkbox } from "@/pkg/liquid-glass/controls/Checkbox";
import { GlassInput } from "@/pkg/liquid-glass/glass-input";

const LOGIN_LOCALE_LABELS: Record<I18nLocale, string> = {
  en: "English",
  "zh-CN": "简体中文",
  "zh-TW": "繁體中文",
  "ja-JP": "日本語",
};

export interface LoginPageProps {
  readonly config: ConfigData;
  readonly locale: I18nLocale;
  readonly messages: I18nMessages;
  readonly onLocaleChange: (locale: I18nLocale) => void;
}

/**
 * Validates login form inputs and returns a localized error message, or null
 * when inputs satisfy basic requirements.
 */
function login_validateForm(
  username: string,
  password: string,
  messages: I18nMessages,
): string | null {
  if (!username.trim()) {
    return messages.errUsernameRequired;
  }
  if (!password) {
    return messages.errPasswordRequired;
  }
  return null;
}

/**
 * Renders the Liquid Glass UI login page using runtime configuration (siteName
 * and apiUrl), dynamically loaded i18n messages, and WebP sprite atlas icons.
 *
 * Inputs are kept uncontrolled via refs with `clearable={false}` so typing
 * triggers zero React re-renders and zero WebGL2 droplet animations.
 */
export function login_Page({
  config,
  locale,
  messages,
  onLocaleChange,
}: LoginPageProps) {
  const usernameRef = useRef<HTMLInputElement>(null);
  const passwordRef = useRef<HTMLInputElement>(null);
  const [remember, setRemember] = useState(true);
  const [showPassword, setShowPassword] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [signedInUser, setSignedInUser] = useState<string | null>(null);
  const [resetKey, setResetKey] = useState(0);
  const [langMenuOpen, setLangMenuOpen] = useState(false);
  const langMenuRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!langMenuOpen) return;
    const handlePointerDown = (event: PointerEvent) => {
      if (
        langMenuRef.current &&
        !langMenuRef.current.contains(event.target as Node)
      ) {
        setLangMenuOpen(false);
      }
    };
    document.addEventListener("pointerdown", handlePointerDown);
    return () => {
      document.removeEventListener("pointerdown", handlePointerDown);
    };
  }, [langMenuOpen]);

  const userStartIcon = useMemo(
    () => (
      <span className="text-white/85">
        <IconSprite pack="regular" name="user" size={16} />
      </span>
    ),
    [],
  );

  const lockStartIcon = useMemo(
    () => (
      <span className="text-white/85">
        <IconSprite pack="solid" name="lock" size={15} />
      </span>
    ),
    [],
  );

  const submitIcon = useMemo(
    () => <IconSprite pack="solid" name="right-to-bracket" size={15} />,
    [],
  );

  const login_runAction = useCallback(async () => {
    setErrorMessage(null);
    const username = usernameRef.current?.value ?? "";
    const password = passwordRef.current?.value ?? "";
    const validationError = login_validateForm(username, password, messages);
    if (validationError) {
      setErrorMessage(validationError);
      throw new Error(validationError);
    }

    const result = await auth_Login(config.apiUrl, {
      username,
      password,
      remember,
    });
    if (!result.ok) {
      setErrorMessage(messages.errLoginFailed);
      throw new Error(result.message);
    }
    setSignedInUser(result.username);
  }, [config.apiUrl, messages, remember]);

  const login_handleSubmit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
  };

  const login_handleReset = () => {
    setSignedInUser(null);
    setErrorMessage(null);
    setShowPassword(false);
    if (passwordRef.current) passwordRef.current.value = "";
    setResetKey((prev) => prev + 1);
  };

  const login_selectLocale = (nextLocale: I18nLocale) => {
    setLangMenuOpen(false);
    setErrorMessage(null);
    onLocaleChange(nextLocale);
  };

  return (
    <div className="relative flex min-h-screen w-full items-center justify-center px-4 py-10">
      {/* Static high-resolution robot backdrop for smooth, lag-free glass refraction */}
      <div className="login-backdrop" aria-hidden="true" />

      <main className="relative z-10 w-full max-w-[420px]">
        <GlassCard tintAmount="default" className="w-full p-7 shadow-2xl sm:p-8">
          {/* Brand header */}
          <div className="mb-7 flex flex-col items-center text-center">
            <div className="mb-4 flex h-14 w-14 items-center justify-center rounded-2xl bg-white/60 text-sky-600 shadow-inner ring-1 ring-white/70">
              <IconSprite pack="solid" name="microphone" size={26} />
            </div>
            <h1 className="text-2xl font-semibold tracking-tight text-white">
              {config.siteName}
            </h1>
            <p className="mt-1.5 text-sm text-white/85">{messages.subtitle}</p>
            <div className="mt-3">
              <span className="inline-flex items-center gap-1.5 rounded-full border border-white/30 bg-white/15 px-3 py-1 text-xs font-medium text-white/90 shadow-xs backdrop-blur-md">
                <IconSprite pack="solid" name="shield-halved" size={12} />
                <span>{messages.secureBadge}</span>
              </span>
            </div>
          </div>

          {signedInUser ? (
            <div className="flex flex-col items-center space-y-5 py-2 text-center">
              <div className="flex h-12 w-12 items-center justify-center rounded-full bg-emerald-400/20 text-emerald-300 ring-1 ring-emerald-300/35">
                <IconSprite pack="solid" name="circle-check" size={24} />
              </div>
              <div>
                <h2 className="text-lg font-semibold text-white">
                  {messages.successTitle}
                </h2>
                <p className="mt-1 text-sm text-white/80">
                  {i18n_Format(messages.welcomeBack, { username: signedInUser })}
                </p>
              </div>
              <GlassButton
                type="button"
                material="clear"
                className="w-full text-white"
                onClick={login_handleReset}
              >
                {messages.backToLogin}
              </GlassButton>
            </div>
          ) : (
            <form onSubmit={login_handleSubmit} className="space-y-4" noValidate>
              {/* Username field (uncontrolled, no clear droplet) */}
              <GlassInput
                ref={usernameRef}
                id="login-username"
                name="username"
                type="text"
                size="lg"
                autoComplete="username"
                aria-label={messages.usernameLabel}
                placeholder={messages.usernamePlaceholder}
                clearable={false}
                start={userStartIcon}
                className="w-full"
              />

              {/* Password field + circular visibility toggle button */}
              <div className="flex w-full items-center gap-2.5">
                <GlassInput
                  ref={passwordRef}
                  id="login-password"
                  name="password"
                  type={showPassword ? "text" : "password"}
                  size="lg"
                  autoComplete="current-password"
                  aria-label={messages.passwordLabel}
                  placeholder={messages.passwordPlaceholder}
                  clearable={false}
                  start={lockStartIcon}
                  className="min-w-0 flex-1"
                />
                <button
                  type="button"
                  onClick={() => setShowPassword((prev) => !prev)}
                  aria-label={
                    showPassword ? messages.hidePassword : messages.showPassword
                  }
                  aria-pressed={showPassword}
                  className="flex h-12 w-12 shrink-0 cursor-pointer items-center justify-center rounded-full border border-white/25 bg-white/15 text-white/85 shadow-sm backdrop-blur-md transition-colors hover:bg-white/25 hover:text-white active:scale-95"
                >
                  <IconSprite
                    pack="regular"
                    name={showPassword ? "eye-slash" : "eye"}
                    size={17}
                  />
                </button>
              </div>

              {/* Remember me & language switcher */}
              <div className="flex items-center justify-between pt-1">
                <Checkbox
                  checked={remember}
                  onChange={setRemember}
                  label={messages.rememberMe}
                  size="sm"
                  theme="dark"
                />

                <div className="relative" ref={langMenuRef}>
                  <button
                    type="button"
                    aria-label={messages.switchLanguage}
                    aria-expanded={langMenuOpen}
                    onClick={() => setLangMenuOpen((prev) => !prev)}
                    className="flex cursor-pointer items-center gap-1.5 rounded-full px-2.5 py-1 text-xs text-white/85 transition-colors hover:bg-white/15 hover:text-white"
                  >
                    <IconSprite pack="solid" name="globe" size={13} />
                    <span>{messages.languageName}</span>
                  </button>

                  {langMenuOpen && (
                    <div
                      role="menu"
                      className="absolute right-0 bottom-full z-20 mb-2 min-w-[128px] overflow-hidden rounded-2xl border border-white/25 bg-slate-900/85 p-1 shadow-xl backdrop-blur-xl"
                    >
                      {I18N_SUPPORTED.map((item) => {
                        const active = item === locale;
                        return (
                          <button
                            key={item}
                            type="button"
                            role="menuitem"
                            onClick={() => login_selectLocale(item)}
                            className={`flex w-full cursor-pointer items-center justify-between rounded-xl px-3 py-1.5 text-left text-xs transition-colors ${
                              active
                                ? "bg-sky-500/35 font-medium text-white"
                                : "text-white/80 hover:bg-white/15 hover:text-white"
                            }`}
                          >
                            <span>{LOGIN_LOCALE_LABELS[item]}</span>
                            {active && (
                              <IconSprite
                                pack="solid"
                                name="circle-check"
                                size={11}
                              />
                            )}
                          </button>
                        );
                      })}
                    </div>
                  )}
                </div>
              </div>

              {/* Error banner */}
              {errorMessage && (
                <div
                  role="alert"
                  className="flex items-center gap-2 rounded-2xl border border-rose-400/40 bg-rose-500/20 px-3.5 py-2.5 text-sm text-rose-100"
                >
                  <IconSprite pack="solid" name="circle-exclamation" size={15} />
                  <span>{errorMessage}</span>
                </div>
              )}

              {/* Submit action */}
              <div className="pt-2">
                <GlassActionButton
                  type="submit"
                  size="lg"
                  material="tinted"
                  className="w-full justify-center bg-sky-600 text-white"
                  pendingLabel={messages.pending}
                  successLabel={messages.success}
                  errorLabel={messages.retry}
                  resetKey={resetKey}
                  icon={submitIcon}
                  onAction={login_runAction}
                >
                  {messages.submit}
                </GlassActionButton>
              </div>
            </form>
          )}
        </GlassCard>
      </main>
    </div>
  );
}
