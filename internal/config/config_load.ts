export interface ConfigData {
  readonly apiUrl: string;
  readonly siteName: string;
}

export const CONFIG_DEFAULT: ConfigData = {
  apiUrl: "http://localhost:8080/api",
  siteName: "lzvoxd",
};

const CONFIG_LOAD_TIMEOUT_MS = 2500;

/**
 * Validates and normalizes a raw JSON payload read from /config.json.
 */
function config_parsePayload(raw: unknown): ConfigData {
  if (typeof raw !== "object" || raw === null) {
    throw new Error("config.json payload must be a JSON object");
  }
  const record = raw as Record<string, unknown>;
  const apiUrl = typeof record.apiUrl === "string" ? record.apiUrl.trim() : "";
  const siteName = typeof record.siteName === "string" ? record.siteName.trim() : "";

  if (!apiUrl) {
    throw new Error("config.json is missing a non-empty string field: apiUrl");
  }
  if (!siteName) {
    throw new Error("config.json is missing a non-empty string field: siteName");
  }
  return { apiUrl, siteName };
}

/**
 * Loads runtime deployment configuration from /config.json.
 * Falls back to CONFIG_DEFAULT if loading or validation fails, logging a warning.
 *
 * @param url Optional override URL for testing or custom deployments.
 * @returns Resolved ConfigData object.
 */
export async function config_Load(url = "/config.json"): Promise<ConfigData> {
  const controller = new AbortController();
  const timeout = window.setTimeout(
    () => controller.abort(),
    CONFIG_LOAD_TIMEOUT_MS,
  );
  try {
    const response = await fetch(url, {
      cache: "no-store",
      signal: controller.signal,
    });
    if (!response.ok) {
      throw new Error(`HTTP ${response.status} ${response.statusText}`);
    }
    const payload: unknown = await response.json();
    const parsed = config_parsePayload(payload);
    console.info("[INFO] Loaded runtime config:", parsed.siteName, parsed.apiUrl);
    return parsed;
  } catch (err) {
    const message = err instanceof Error ? err.message : String(err);
    console.warn(`[WARN] Failed to load ${url} (${message}); using default config`);
    return CONFIG_DEFAULT;
  } finally {
    window.clearTimeout(timeout);
  }
}
