export interface AuthLoginRequest {
  readonly username: string;
  readonly password: string;
  readonly remember: boolean;
}

export interface AuthLoginResult {
  readonly ok: boolean;
  readonly username: string;
  readonly message: string;
}

/**
 * Performs a mock login that always returns success without sending a network
 * request. Accepts apiUrl so the backend endpoint can be wired later.
 *
 * @param apiUrl Backend API base URL from config.json (reserved for future use).
 * @param req Login credentials entered by the user.
 * @returns Resolved AuthLoginResult indicating success.
 */
export async function auth_Login(
  apiUrl: string,
  req: AuthLoginRequest,
): Promise<AuthLoginResult> {
  const username = req.username.trim();
  console.info(
    `[INFO] Mock login succeeded for user "${username}" (target apiUrl: ${apiUrl})`,
  );
  // Brief delay so the Liquid Glass action button merge/loading transition is visible.
  await new Promise((resolve) => setTimeout(resolve, 450));
  return {
    ok: true,
    username,
    message: "ok",
  };
}
