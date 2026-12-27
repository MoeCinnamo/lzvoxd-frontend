export interface AuthLoginRequest {
  readonly username: string;
  readonly password: string;
  readonly remember: boolean;
}

export interface AuthSession {
  readonly username: string;
  readonly expiresAt: string;
  readonly remember: boolean;
}

export interface AuthLoginResult {
  readonly ok: boolean;
  readonly username: string;
  readonly expiresAt: string;
  readonly status: number;
  readonly message: string;
}

const AUTH_STORAGE_KEY = "lzvoxd_session";

function auth_trimTrailingSlash(url: string): string {
  return url.replace(/\/+$/, "");
}

/**
 * Computes lowercase hexadecimal SHA-256 hash using the Web Crypto API.
 * Matches the backend double-hashing protocol where the client submits
 * `passwordHash` and the server applies Argon2id.
 */
async function auth_hashPassword(password: string): Promise<string> {
  if (!globalThis.crypto?.subtle) {
    throw new Error("Web Crypto API (crypto.subtle) is unavailable; use HTTPS or localhost");
  }
  const encoded = new TextEncoder().encode(password);
  const digest = await globalThis.crypto.subtle.digest("SHA-256", encoded);
  return Array.from(new Uint8Array(digest))
    .map((byte) => byte.toString(16).padStart(2, "0"))
    .join("");
}

function auth_parseStoredSession(raw: string | null): AuthSession | null {
  if (!raw) return null;
  try {
    const parsed = JSON.parse(raw) as Partial<AuthSession>;
    if (
      typeof parsed.username !== "string" ||
      !parsed.username.trim() ||
      typeof parsed.expiresAt !== "string"
    ) {
      return null;
    }
    const expiresMs = Date.parse(parsed.expiresAt);
    if (Number.isFinite(expiresMs) && expiresMs <= Date.now()) {
      return null;
    }
    return {
      username: parsed.username,
      expiresAt: parsed.expiresAt,
      remember: Boolean(parsed.remember),
    };
  } catch {
    return null;
  }
}

/**
 * Reads cached non-sensitive session metadata (username and expiration).
 * Actual authentication is enforced by the backend `Authentication` cookie.
 */
export function auth_GetSession(): AuthSession | null {
  try {
    const fromSession = auth_parseStoredSession(
      window.sessionStorage.getItem(AUTH_STORAGE_KEY),
    );
    if (fromSession) return fromSession;
    const fromLocal = auth_parseStoredSession(
      window.localStorage.getItem(AUTH_STORAGE_KEY),
    );
    if (fromLocal) return fromLocal;
    auth_ClearSession();
    return null;
  } catch {
    return null;
  }
}

/**
 * Saves non-sensitive session metadata after a successful login.
 */
export function auth_SaveSession(session: AuthSession): void {
  try {
    const payload = JSON.stringify(session);
    if (session.remember) {
      window.localStorage.setItem(AUTH_STORAGE_KEY, payload);
      window.sessionStorage.removeItem(AUTH_STORAGE_KEY);
    } else {
      window.sessionStorage.setItem(AUTH_STORAGE_KEY, payload);
      window.localStorage.removeItem(AUTH_STORAGE_KEY);
    }
  } catch {
    // Ignore storage quota or privacy-mode errors.
  }
}

/**
 * Clears cached client-side session metadata.
 */
export function auth_ClearSession(): void {
  try {
    window.sessionStorage.removeItem(AUTH_STORAGE_KEY);
    window.localStorage.removeItem(AUTH_STORAGE_KEY);
  } catch {
    // Ignore storage access errors.
  }
}

/**
 * Authenticates against `POST {apiUrl}/login` using SHA-256 `passwordHash` and
 * `credentials: "include"` so the `Authentication` HttpOnly cookie works over
 * both HTTP and HTTPS.
 *
 * @param apiUrl Backend API base URL from config.json.
 * @param req Login credentials entered by the user.
 * @returns Resolved AuthLoginResult describing success or failure.
 */
export async function auth_Login(
  apiUrl: string,
  req: AuthLoginRequest,
): Promise<AuthLoginResult> {
  const username = req.username.trim();
  const endpoint = `${auth_trimTrailingSlash(apiUrl)}/login`;

  try {
    const passwordHash = await auth_hashPassword(req.password);
    const response = await fetch(endpoint, {
      method: "POST",
      credentials: "include",
      headers: {
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        username,
        passwordHash,
        remember: req.remember,
      }),
    });

    const data = (await response.json().catch(() => null)) as {
      code?: number;
      message?: string;
      username?: string;
      expiresAt?: string;
    } | null;

    if (!response.ok) {
      const msg = data?.message ?? `HTTP ${response.status}`;
      console.warn(`[WARN] Login failed (${response.status}): ${msg}`);
      return {
        ok: false,
        username,
        expiresAt: "",
        status: response.status,
        message: msg,
      };
    }

    const session: AuthSession = {
      username: typeof data?.username === "string" && data.username ? data.username : username,
      expiresAt: typeof data?.expiresAt === "string" ? data.expiresAt : "",
      remember: req.remember,
    };
    auth_SaveSession(session);
    console.info(`[INFO] Login succeeded for user "${session.username}"`);

    return {
      ok: true,
      username: session.username,
      expiresAt: session.expiresAt,
      status: response.status,
      message: data?.message ?? "OK",
    };
  } catch (err) {
    const message = err instanceof Error ? err.message : String(err);
    console.error(`[ERROR] Login request failed: ${message}`);
    return {
      ok: false,
      username,
      expiresAt: "",
      status: 0,
      message,
    };
  }
}

/**
 * Clears local session metadata on sign-out.
 */
export function auth_Logout(): void {
  auth_ClearSession();
  console.info("[INFO] Signed out locally");
}
