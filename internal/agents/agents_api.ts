export interface AgentItem {
  readonly id: number;
  readonly name: string;
  readonly userId: number;
}

export interface AgentsListResult {
  readonly ok: boolean;
  readonly status: number;
  readonly unauthorized: boolean;
  readonly agents: readonly AgentItem[];
  readonly message: string;
}

export interface AgentsActionResult {
  readonly ok: boolean;
  readonly status: number;
  readonly unauthorized: boolean;
  readonly message: string;
}

function agents_trimTrailingSlash(url: string): string {
  return url.replace(/\/+$/, "");
}

/**
 * Fetches agents owned by the currently authenticated user via
 * `GET {apiUrl}/agents/list`. Sends cookies via `credentials: "include"` for
 * both HTTP and HTTPS deployments.
 */
export async function agents_List(apiUrl: string): Promise<AgentsListResult> {
  const endpoint = `${agents_trimTrailingSlash(apiUrl)}/agents/list`;
  try {
    const response = await fetch(endpoint, {
      method: "GET",
      credentials: "include",
    });

    const data = (await response.json().catch(() => null)) as {
      agents?: AgentItem[];
      message?: string;
    } | null;

    if (!response.ok) {
      const message = data?.message ?? `HTTP ${response.status}`;
      console.warn(`[WARN] Failed to list agents (${response.status}): ${message}`);
      return {
        ok: false,
        status: response.status,
        unauthorized: response.status === 401,
        agents: [],
        message,
      };
    }

    const agents = Array.isArray(data?.agents) ? data.agents : [];
    console.info(`[INFO] Loaded ${agents.length} agent(s)`);
    return {
      ok: true,
      status: response.status,
      unauthorized: false,
      agents,
      message: data?.message ?? "OK",
    };
  } catch (err) {
    const message = err instanceof Error ? err.message : String(err);
    console.error(`[ERROR] Agents list request failed: ${message}`);
    return {
      ok: false,
      status: 0,
      unauthorized: false,
      agents: [],
      message,
    };
  }
}

/**
 * Creates a new agent bound to the currently authenticated user via
 * `POST {apiUrl}/agents/add`.
 */
export async function agents_Add(
  apiUrl: string,
  name: string,
): Promise<AgentsActionResult> {
  const trimmed = name.trim();
  const endpoint = `${agents_trimTrailingSlash(apiUrl)}/agents/add`;
  try {
    const response = await fetch(endpoint, {
      method: "POST",
      credentials: "include",
      headers: {
        "Content-Type": "application/json",
      },
      body: JSON.stringify({ name: trimmed }),
    });

    const data = (await response.json().catch(() => null)) as {
      message?: string;
    } | null;

    if (!response.ok) {
      const message = data?.message ?? `HTTP ${response.status}`;
      console.warn(`[WARN] Failed to add agent (${response.status}): ${message}`);
      return {
        ok: false,
        status: response.status,
        unauthorized: response.status === 401,
        message,
      };
    }

    console.info(`[INFO] Added agent "${trimmed}"`);
    return {
      ok: true,
      status: response.status,
      unauthorized: false,
      message: data?.message ?? "OK",
    };
  } catch (err) {
    const message = err instanceof Error ? err.message : String(err);
    console.error(`[ERROR] Add agent request failed: ${message}`);
    return {
      ok: false,
      status: 0,
      unauthorized: false,
      message,
    };
  }
}

/**
 * Deletes an agent owned by the currently authenticated user via
 * `DELETE {apiUrl}/agents/delete?id=<id>`.
 */
export async function agents_Delete(
  apiUrl: string,
  id: number,
): Promise<AgentsActionResult> {
  const endpoint = `${agents_trimTrailingSlash(apiUrl)}/agents/delete?id=${encodeURIComponent(String(id))}`;
  try {
    const response = await fetch(endpoint, {
      method: "DELETE",
      credentials: "include",
    });

    const data = (await response.json().catch(() => null)) as {
      message?: string;
    } | null;

    if (!response.ok) {
      const message = data?.message ?? `HTTP ${response.status}`;
      console.warn(`[WARN] Failed to delete agent ${id} (${response.status}): ${message}`);
      return {
        ok: false,
        status: response.status,
        unauthorized: response.status === 401,
        message,
      };
    }

    console.info(`[INFO] Deleted agent ${id}`);
    return {
      ok: true,
      status: response.status,
      unauthorized: false,
      message: data?.message ?? "OK",
    };
  } catch (err) {
    const message = err instanceof Error ? err.message : String(err);
    console.error(`[ERROR] Delete agent request failed: ${message}`);
    return {
      ok: false,
      status: 0,
      unauthorized: false,
      message,
    };
  }
}
