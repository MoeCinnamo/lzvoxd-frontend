export type RouterPath = "/login" | "/agents" | "/users" | "/settings";

export const ROUTER_CONSOLE_PATHS: readonly Exclude<RouterPath, "/login">[] = [
  "/agents",
  "/users",
  "/settings",
];

const ROUTER_ALL_PATHS = new Set<string>([
  "/login",
  ...ROUTER_CONSOLE_PATHS,
]);

/**
 * Parses a raw `window.location.hash` value into a known application route,
 * returning null when the hash is empty or unrecognized.
 */
export function router_Parse(hash: string): RouterPath | null {
  const cleaned = hash.replace(/^#/, "").split("?")[0].trim();
  const normalized = cleaned.startsWith("/") ? cleaned : `/${cleaned}`;
  if (normalized === "/" || normalized === "") {
    return null;
  }
  const trimmed = normalized.length > 1 ? normalized.replace(/\/+$/, "") : normalized;
  return ROUTER_ALL_PATHS.has(trimmed) ? (trimmed as RouterPath) : null;
}

/**
 * Resolves the canonical route for the current authentication state.
 * Unauthenticated users are always routed to `/login`; authenticated users
 * attempting `/login`, root, or unknown paths are routed to `/agents`.
 */
export function router_NormalizePath(
  hash: string,
  authenticated: boolean,
): RouterPath {
  if (!authenticated) {
    return "/login";
  }
  const parsed = router_Parse(hash);
  if (!parsed || parsed === "/login") {
    return "/agents";
  }
  return parsed;
}

/**
 * Updates `window.location.hash` to navigate to the specified route.
 *
 * @param path Target route path (e.g. "/login", "/agents").
 * @param replace When true, replaces the current history entry instead of pushing.
 */
export function router_Navigate(path: RouterPath, replace = false): void {
  const targetHash = `#${path}`;
  if (window.location.hash === targetHash) {
    return;
  }
  if (replace) {
    window.history.replaceState(null, "", targetHash);
    window.dispatchEvent(new HashChangeEvent("hashchange"));
  } else {
    window.location.hash = targetHash;
  }
}
