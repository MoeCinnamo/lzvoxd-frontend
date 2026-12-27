import { useCallback, useMemo, useRef, useState, type FormEvent, type PointerEvent } from "react";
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
import { GlassSelect, type GlassSelectOption } from "@/pkg/liquid-glass/glass-select";

const LOGIN_LOCALE_OPTIONS: GlassSelectOption[] = I18N_SUPPORTED.map((code) => ({
  value: code,
  label: {
    en: "English",
    "zh-CN": "简体中文",
    "zh-TW": "繁體中文",
    "ja-JP": "日本語",
  }[code],
}));

export interface LoginPageProps {
  readonly config: ConfigData;
  readonly locale: I18nLocale;
  readonly messages: I18nMessages;
  readonly onLocaleChange: (locale: I18nLocale) => void;
  readonly onLoginSuccess?: (username: string) => void;
}

/**
 * Updates CSS custom properties so the wrapped control gently follows the
 * pointer while hovered without triggering React re-renders.
 */
function login_followPointer(event: PointerEvent<HTMLElement>): void {
  const el = event.currentTarget;
  const rect = el.getBoundingClientRect();
  if (rect.width === 0 || rect.height === 0) return;
  const px = (event.clientX - rect.left) / rect.width - 0.5;
  const py = (event.clientY - rect.top) / rect.height - 0.5;
  el.style.setProperty("--mx", `${(px * 8).toFixed(2)}px`);
  el.style.setProperty("--my", `${(py * 5).toFixed(2)}px`);
}

function login_resetPointer(event: PointerEvent<HTMLElement>): void {
  const el = event.currentTarget;
  el.style.setProperty("--mx", "0px");
  el.style.setProperty("--my", "0px");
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
  onLoginSuccess,
}: LoginPageProps) {
  const usernameRef = useRef<HTMLInputElement>(null);
  const passwordRef = useRef<HTMLInputElement>(null);
  const pendingUserRef = useRef<string | null>(null);
  const [remember, setRemember] = useState(true);
  const [showPassword, setShowPassword] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [signedInUser, setSignedInUser] = useState<string | null>(null);
  const [resetKey, setResetKey] = useState(0);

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
      setErrorMessage(
        result.status === 401
          ? messages.errLoginFailed
          : result.message || messages.errLoginFailed,
      );
      throw new Error(result.message);
    }
    pendingUserRef.current = result.username;
  }, [config.apiUrl, messages, remember]);

  const login_handleSubmit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
  };

  const login_handleReset = () => {
    pendingUserRef.current = null;
    setSignedInUser(null);
    setErrorMessage(null);
    setShowPassword(false);
    if (passwordRef.current) passwordRef.current.value = "";
    setResetKey((prev) => prev + 1);
  };

  const login_selectLocale = (nextLocale: I18nLocale) => {
    setErrorMessage(null);
    onLocaleChange(nextLocale);
  };

  return (
    <div className="relative flex min-h-screen w-full items-center justify-center px-4 py-10">
      {/* Static high-resolution robot backdrop for smooth, lag-free glass refraction */}
      <div className="login-backdrop" aria-hidden="true" />

      <main className="relative z-10 w-full max-w-[420px]">
        <GlassCard
          tintAmount="default"
          className="login-enter w-full bg-slate-900/45 p-7 shadow-2xl sm:p-8"
        >
          {/* Brand header */}
          <div className="login-enter login-enter-1 mb-7 flex flex-col items-center text-center">
            <div className="mb-4 flex h-14 w-14 items-center justify-center rounded-2xl bg-white/60 text-sky-600 shadow-inner ring-1 ring-white/70">
              <IconSprite pack="solid" name="microphone" size={26} />
            </div>
            <h1 className="text-2xl font-semibold tracking-tight text-white">
              {config.siteName}
            </h1>
            <p className="mt-1.5 text-sm text-white/85">{messages.subtitle}</p>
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
              <div className="login-enter login-enter-2">
                <div
                  className="login-follow-swell"
                  onPointerMove={login_followPointer}
                  onPointerLeave={login_resetPointer}
                >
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
                    swell
                    start={userStartIcon}
                    className="login-glass-field w-full"
                  />
                </div>
              </div>

              {/* Password field + circular visibility toggle button */}
              <div className="login-enter login-enter-3 flex w-full items-center gap-2.5">
                <div
                  className="login-follow-swell min-w-0 flex-1"
                  onPointerMove={login_followPointer}
                  onPointerLeave={login_resetPointer}
                >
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
                    swell
                    start={lockStartIcon}
                    className="login-glass-field w-full"
                  />
                </div>
                <div
                  className="login-follow-swell shrink-0"
                  onPointerMove={login_followPointer}
                  onPointerLeave={login_resetPointer}
                >
                  <GlassButton
                    type="button"
                    size="lg"
                    material="clear"
                    tempo="quick"
                    onClick={() => setShowPassword((prev) => !prev)}
                    aria-label={
                      showPassword ? messages.hidePassword : messages.showPassword
                    }
                    aria-pressed={showPassword}
                    icon={
                      <IconSprite
                        pack="regular"
                        name={showPassword ? "eye-slash" : "eye"}
                        size={17}
                      />
                    }
                    className="login-glass-field h-12 w-12 !px-0 text-white/90"
                  />
                </div>
              </div>

              {/* Remember me & animated Liquid Glass language select */}
              <div className="login-enter login-enter-4 flex items-center justify-between gap-3 pt-1">
                <div className="inline-flex items-center gap-2.5 select-none">
                  <div
                    className="login-follow-swell shrink-0"
                    onPointerMove={login_followPointer}
                    onPointerLeave={login_resetPointer}
                  >
                    <Checkbox
                      checked={remember}
                      onChange={setRemember}
                      label=""
                      size="sm"
                      theme="light"
                    />
                  </div>
                  <span
                    onClick={() => setRemember((prev) => !prev)}
                    className="cursor-pointer text-[13px] leading-5 font-medium text-white/90 hover:text-white"
                  >
                    {messages.rememberMe}
                  </span>
                </div>

                <div
                  className="login-follow-swell"
                  onPointerMove={login_followPointer}
                  onPointerLeave={login_resetPointer}
                >
                  <GlassSelect
                    label=""
                    value={locale}
                    onValueChange={(next) => {
                      if (next) login_selectLocale(next as I18nLocale);
                    }}
                    options={LOGIN_LOCALE_OPTIONS}
                    tempo="quick"
                    startIcon={
                      <IconSprite
                        pack="solid"
                        name="globe"
                        size={13}
                        className="text-white/85"
                      />
                    }
                    className="w-[134px] gap-0 [&_button]:h-9 [&_button]:border-white/15 [&_button]:bg-slate-900/32 [&_button]:pr-3 [&_button]:pl-3.5 [&_button]:text-xs [&_button]:text-white/90 [&_label]:hidden"
                  />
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

              {/* Submit action with Liquid Glass Sweep page transition */}
              <div className="login-enter login-enter-5 pt-2">
                <div
                  className="login-follow-swell"
                  onPointerMove={login_followPointer}
                  onPointerLeave={login_resetPointer}
                >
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
                    sweep={{
                      change: () => {
                        if (pendingUserRef.current) {
                          if (onLoginSuccess) {
                            onLoginSuccess(pendingUserRef.current);
                          } else {
                            setSignedInUser(pendingUserRef.current);
                          }
                        }
                      },
                    }}
                  >
                    {messages.submit}
                  </GlassActionButton>
                </div>
              </div>
            </form>
          )}
        </GlassCard>
      </main>
    </div>
  );
}
