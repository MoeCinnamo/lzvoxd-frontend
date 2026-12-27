import { useState, type FormEvent } from "react";
import {
  GlassActionButton,
  GlassButton,
  GlassCard,
} from "@/pkg/liquid-glass";
import { Checkbox } from "@/pkg/liquid-glass/controls/Checkbox";
import { GlassInput } from "@/pkg/liquid-glass/glass-input";
import { auth_Login } from "@/internal/auth/auth_api";
import type { ConfigData } from "@/internal/config/config_load";
import { icon_Sprite as IconSprite } from "@/internal/icon/icon_Sprite";

export interface LoginPageProps {
  readonly config: ConfigData;
}

/**
 * Validates login form inputs and returns a user-facing Chinese error message,
 * or null when inputs satisfy basic requirements.
 */
function login_validateForm(username: string, password: string): string | null {
  if (!username.trim()) {
    return "请输入用户名或邮箱";
  }
  if (!password) {
    return "请输入密码";
  }
  return null;
}

/**
 * Renders the Liquid Glass UI login page using runtime configuration (siteName
 * and apiUrl) and icons clipped from transparent WebP sprite atlases.
 *
 * @param props Runtime configuration loaded from /config.json.
 * @returns Login page element.
 */
export function login_Page({ config }: LoginPageProps) {
  const [username, setUsername] = useState("");
  const [password, setPassword] = useState("");
  const [remember, setRemember] = useState(true);
  const [showPassword, setShowPassword] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [signedInUser, setSignedInUser] = useState<string | null>(null);
  const [resetKey, setResetKey] = useState(0);

  const login_runAction = async () => {
    setErrorMessage(null);
    const validationError = login_validateForm(username, password);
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
      setErrorMessage("登录失败，请稍后重试");
      throw new Error(result.message);
    }
    setSignedInUser(result.username);
  };

  const login_handleSubmit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
  };

  const login_handleReset = () => {
    setSignedInUser(null);
    setErrorMessage(null);
    setPassword("");
    setResetKey((prev) => prev + 1);
  };

  return (
    <div className="relative flex min-h-screen w-full items-center justify-center px-4 py-10">
      {/* Ambient animated backdrop so WebGL2 glass refraction visibly bends light */}
      <div className="login-backdrop" aria-hidden="true">
        <div className="login-orb login-orb-a" />
        <div className="login-orb login-orb-b" />
        <div className="login-orb login-orb-c" />
      </div>

      <main className="relative z-10 w-full max-w-[420px]">
        <GlassCard
          live
          tintAmount="default"
          className="w-full p-7 shadow-2xl sm:p-8"
        >
          {/* Brand header */}
          <div className="mb-7 flex flex-col items-center text-center">
            <div className="mb-4 flex h-14 w-14 items-center justify-center rounded-2xl bg-white/60 text-sky-600 shadow-inner ring-1 ring-white/70">
              <IconSprite pack="solid" name="microphone" size={26} />
            </div>
            <h1 className="text-2xl font-semibold tracking-tight text-neutral-900">
              {config.siteName}
            </h1>
            <p className="mt-1.5 text-sm text-neutral-700/85">
              登录以继续访问控制台
            </p>
            <div className="mt-3">
              <span className="inline-flex items-center gap-1.5 rounded-full border border-white/50 bg-white/45 px-3 py-1 text-xs font-medium text-neutral-700 shadow-xs backdrop-blur-md">
                <IconSprite pack="solid" name="shield-halved" size={12} />
                <span>安全会话</span>
              </span>
            </div>
          </div>

          {signedInUser ? (
            <div className="flex flex-col items-center space-y-5 py-2 text-center">
              <div className="flex h-12 w-12 items-center justify-center rounded-full bg-emerald-500/20 text-emerald-700 ring-1 ring-emerald-500/30">
                <IconSprite pack="solid" name="circle-check" size={24} />
              </div>
              <div>
                <h2 className="text-lg font-semibold text-neutral-900">
                  登录成功
                </h2>
                <p className="mt-1 text-sm text-neutral-700">
                  欢迎回来，<span className="font-medium">{signedInUser}</span>
                </p>
              </div>
              <GlassButton
                type="button"
                material="clear"
                className="w-full"
                onClick={login_handleReset}
              >
                返回登录页
              </GlassButton>
            </div>
          ) : (
            <form onSubmit={login_handleSubmit} className="space-y-4" noValidate>
              {/* Username field */}
              <div className="space-y-1.5">
                <label
                  htmlFor="login-username"
                  className="block text-sm font-medium text-neutral-800"
                >
                  用户名 / 邮箱
                </label>
                <GlassInput
                  id="login-username"
                  name="username"
                  type="text"
                  size="lg"
                  autoComplete="username"
                  placeholder="请输入用户名或邮箱"
                  value={username}
                  clearLabel="清空用户名"
                  onChange={(e) => {
                    setUsername(e.target.value);
                    if (errorMessage) setErrorMessage(null);
                  }}
                  start={
                    <span className="text-neutral-600">
                      <IconSprite pack="regular" name="user" size={16} />
                    </span>
                  }
                  className="w-full"
                />
              </div>

              {/* Password field */}
              <div className="space-y-1.5">
                <label
                  htmlFor="login-password"
                  className="block text-sm font-medium text-neutral-800"
                >
                  密码
                </label>
                <GlassInput
                  id="login-password"
                  name="password"
                  type={showPassword ? "text" : "password"}
                  size="lg"
                  autoComplete="current-password"
                  placeholder="请输入密码"
                  value={password}
                  clearLabel="清空密码"
                  onChange={(e) => {
                    setPassword(e.target.value);
                    if (errorMessage) setErrorMessage(null);
                  }}
                  start={
                    <span className="text-neutral-600">
                      <IconSprite pack="solid" name="lock" size={15} />
                    </span>
                  }
                  end={
                    <button
                      type="button"
                      onClick={() => setShowPassword((prev) => !prev)}
                      aria-label={showPassword ? "隐藏密码" : "显示密码"}
                      className="flex cursor-pointer items-center justify-center rounded-full p-1 text-neutral-600 transition-colors hover:text-neutral-900"
                    >
                      <IconSprite
                        pack="regular"
                        name={showPassword ? "eye-slash" : "eye"}
                        size={16}
                      />
                    </button>
                  }
                  className="w-full"
                />
              </div>

              {/* Remember me */}
              <div className="flex items-center justify-between pt-1">
                <Checkbox
                  checked={remember}
                  onChange={setRemember}
                  label="记住登录状态"
                  size="sm"
                />
                <span className="flex items-center gap-1 text-xs text-neutral-600">
                  <IconSprite pack="solid" name="globe" size={12} />
                  <span>简体中文</span>
                </span>
              </div>

              {/* Error banner */}
              {errorMessage && (
                <div
                  role="alert"
                  className="flex items-center gap-2 rounded-2xl border border-rose-500/30 bg-rose-500/15 px-3.5 py-2.5 text-sm text-rose-900"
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
                  pendingLabel="正在登录"
                  successLabel="登录成功"
                  errorLabel="请重试"
                  resetKey={resetKey}
                  icon={
                    <IconSprite pack="solid" name="right-to-bracket" size={15} />
                  }
                  onAction={login_runAction}
                >
                  登录
                </GlassActionButton>
              </div>
            </form>
          )}
        </GlassCard>

        <footer className="mt-5 text-center text-xs text-white/75">
          {config.siteName} · Liquid Glass UI
        </footer>
      </main>
    </div>
  );
}
