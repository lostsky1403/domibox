/**
 * JMAP client against Stalwart v1.1.1.
 *
 * Ported from the PoC runner (`infra/poc/stalwart/scripts/poc_runner.py`),
 * keeping its strict response validation: HTTP 200 alone is NEVER success.
 * Every call id must come back exactly once, the method name must match,
 * `type: "error"` fails, non-empty notCreated/notUpdated/notDestroyed fails,
 * and `Foo/get` responses must carry a real list under `data` or `list`
 * (Stalwart returns `list` where standard JMAP returns `data`).
 *
 * PoC-observed quirks, preserved here:
 * - GET /jmap/ is 404. The session document lives at /.well-known/jmap
 *   (307 -> /jmap/session). Session discovery therefore uses that path.
 * - `urn:stalwart:jmap` appears under accounts[].accountCapabilities, not at
 *   the top level, so the capability check uses the union of both places.
 * - Management calls use using ["urn:ietf:params:jmap:core", "urn:stalwart:jmap"];
 *   mail calls use ["urn:ietf:params:jmap:core", "urn:ietf:params:jmap:mail"].
 */

export class JmapError extends Error {}

export const USING_MGMT = ["urn:ietf:params:jmap:core", "urn:stalwart:jmap"];
export const USING_MAIL = ["urn:ietf:params:jmap:core", "urn:ietf:params:jmap:mail"];

export const REQUIRED_CAPABILITIES = [
  "urn:ietf:params:jmap:core",
  "urn:stalwart:jmap",
  "urn:ietf:params:jmap:mail",
] as const;

/** Response shape required per method: Foo/get must carry a list. */
const RESPONSE_SHAPES: Record<string, string[]> = {
  "x:Domain/query": ["ids"],
  "x:Domain/get": ["data"],
  "x:Account/get": ["data"],
  "Email/query": ["ids"],
  "Email/get": ["data"],
};

export type FetchImpl = (
  url: string,
  init?: { method?: string; headers?: Record<string, string>; body?: string },
) => Promise<{ status: number; text: () => Promise<string> }>;

export type MethodResponse = Record<string, unknown>;

export interface EmailSummary {
  id: string;
  subject: string | null;
  receivedAt: string | null;
  from: Array<{ email?: string; name?: string }>;
  to: Array<{ email?: string; name?: string }>;
  hasAttachment: boolean;
  preview: string | null;
  keywords: Record<string, boolean>;
}

const defaultFetch: FetchImpl = async (url, init) => {
  const res = await fetch(url, {
    method: init?.method,
    headers: init?.headers,
    body: init?.body,
  });
  return { status: res.status, text: () => res.text() };
};

export class JmapClient {
  private readonly url: string;
  private readonly authHeader: string;
  private readonly fetchImpl: FetchImpl;

  /**
   * @param url JMAP API endpoint, e.g. http://host.docker.internal:18082/jmap/
   * @param user Stalwart admin (or account) username for Basic auth
   * @param password Stalwart password (never logged)
   * @param fetchImpl injectable transport (tests pass a mock)
   */
  constructor(url: string, user: string, password: string, fetchImpl: FetchImpl = defaultFetch) {
    this.url = url.replace(/\/$/, "") + "/";
    this.authHeader = "Basic " + Buffer.from(`${user}:${password}`, "utf-8").toString("base64");
    this.fetchImpl = fetchImpl;
  }

  private headers(): Record<string, string> {
    return { "Content-Type": "application/json", Authorization: this.authHeader };
  }

  private async parseJson(status: number, text: string): Promise<unknown> {
    if (status !== 200) {
      throw new JmapError(`HTTP ${status} from JMAP endpoint`);
    }
    try {
      return JSON.parse(text) as unknown;
    } catch (err) {
      throw new JmapError(`response is not valid JSON: ${String(err)}`);
    }
  }

  /** Fetch the JMAP session document and verify required capabilities. */
  async session(): Promise<Record<string, unknown>> {
    const sessionUrl = new URL(this.url);
    sessionUrl.pathname = "/.well-known/jmap";
    sessionUrl.search = "";
    sessionUrl.hash = "";
    const res = await this.fetchImpl(sessionUrl.toString(), {
      method: "GET",
      headers: this.headers(),
    });
    const obj = await this.parseJson(res.status, await res.text());
    if (typeof obj !== "object" || obj === null) {
      throw new JmapError("JMAP session response is not an object");
    }
    const caps = (obj as Record<string, unknown>).capabilities;
    if (typeof caps !== "object" || caps === null) {
      throw new JmapError("JMAP session has no capabilities object");
    }
    const available = new Set(Object.keys(caps as Record<string, unknown>));
    const accounts = (obj as Record<string, unknown>).accounts;
    if (typeof accounts === "object" && accounts !== null) {
      for (const account of Object.values(accounts as Record<string, unknown>)) {
        if (typeof account === "object" && account !== null) {
          const ac = (account as Record<string, unknown>).accountCapabilities;
          if (typeof ac === "object" && ac !== null) {
            for (const key of Object.keys(ac as Record<string, unknown>)) available.add(key);
          }
        }
      }
    }
    const missing = REQUIRED_CAPABILITIES.filter((c) => !available.has(c));
    if (missing.length > 0) {
      throw new JmapError(`missing JMAP capabilities: ${missing.join(", ")}`);
    }
    return obj as Record<string, unknown>;
  }

  /**
   * Send JMAP method calls with strict validation (see module docstring).
   * Returns a map of call id -> method arguments.
   */
  async call(
    using: string[],
    methodCalls: Array<[string, Record<string, unknown>, string]>,
  ): Promise<Map<string, MethodResponse>> {
    const expected = new Map<string, string>();
    const requested = new Map<string, Record<string, unknown>>();
    for (const [method, args, callId] of methodCalls) {
      if (!callId) throw new JmapError("requested method call has no valid call id");
      if (expected.has(callId)) throw new JmapError(`duplicate requested call id: ${callId}`);
      if (typeof args !== "object" || args === null) {
        throw new JmapError(`${method}: requested arguments are not an object`);
      }
      expected.set(callId, method);
      requested.set(callId, args);
    }

    const res = await this.fetchImpl(this.url, {
      method: "POST",
      headers: this.headers(),
      body: JSON.stringify({ using, methodCalls }),
    });
    const obj = await this.parseJson(res.status, await res.text());
    const responses =
      typeof obj === "object" && obj !== null
        ? (obj as Record<string, unknown>).methodResponses
        : null;
    if (!Array.isArray(responses)) {
      throw new JmapError("response has no methodResponses array");
    }

    const out = new Map<string, MethodResponse>();
    const seen = new Set<string>();
    for (const item of responses) {
      if (!Array.isArray(item) || item.length !== 3) {
        throw new JmapError("malformed methodResponses entry");
      }
      const [name, args, callId] = item as [unknown, unknown, unknown];
      if (typeof callId !== "string" || !callId) {
        throw new JmapError("response contains a malformed call id");
      }
      if (seen.has(callId)) throw new JmapError(`duplicate call id in response: ${callId}`);
      if (!expected.has(callId)) throw new JmapError(`unexpected call id in response: ${callId}`);
      if (String(name) !== expected.get(callId)) {
        throw new JmapError(
          `method name mismatch for ${callId}: expected ${expected.get(callId)}, got ${name}`,
        );
      }
      if (typeof args !== "object" || args === null) {
        throw new JmapError(`${name}: arguments are not an object`);
      }
      const argsObj = args as Record<string, unknown>;
      if (argsObj.type === "error") {
        const detail = String(
          argsObj.description ?? argsObj.detail ?? "unspecified",
        );
        throw new JmapError(`${name} method error: ${detail}`);
      }
      for (const failureKey of ["notCreated", "notUpdated", "notDestroyed"] as const) {
        const failures = argsObj[failureKey];
        if (typeof failures === "object" && failures !== null && Object.keys(failures).length > 0) {
          throw new JmapError(`${name} ${failureKey}: ${JSON.stringify(failures)}`);
        }
      }
      for (const field of RESPONSE_SHAPES[String(name)] ?? []) {
        // Stalwart's Foo/get returns "list"; standard mail methods use "data".
        const candidates = field === "data" ? [field, "list"] : [field];
        if (!candidates.some((c) => Array.isArray(argsObj[c]))) {
          throw new JmapError(`${name}: missing or invalid ${field} in response`);
        }
      }
      const reqArgs = requested.get(callId) ?? {};
      for (const [operation, resultKey, failureKey] of [
        ["create", "created", "notCreated"],
        ["update", "updated", "notUpdated"],
        ["destroy", "destroyed", "notDestroyed"],
      ] as const) {
        if (operation in reqArgs) {
          if (!(resultKey in argsObj) && !(failureKey in argsObj)) {
            throw new JmapError(`${name}: missing ${resultKey} result`);
          }
          if (resultKey in argsObj) {
            const expectedType = operation === "destroy" ? "array" : "object";
            const actual = argsObj[resultKey];
            const ok =
              expectedType === "array"
                ? Array.isArray(actual)
                : typeof actual === "object" && actual !== null;
            if (!ok) throw new JmapError(`${name}: invalid ${resultKey} result`);
          }
        }
      }
      seen.add(callId);
      out.set(callId, argsObj);
    }
    const missing = [...expected.keys()].filter((id) => !seen.has(id));
    if (missing.length > 0) {
      throw new JmapError(`missing method responses for call ids: ${missing.join(", ")}`);
    }
    return out;
  }

  /** Read a JMAP list, accepting Stalwart's `list` and standard `data`. */
  static objects(args: MethodResponse, field = "data"): Array<Record<string, unknown>> {
    for (const key of [field, "list"]) {
      const value = args[key];
      if (Array.isArray(value)) return value as Array<Record<string, unknown>>;
    }
    return [];
  }

  /**
   * List a mailbox's messages, newest first.
   * @param accountId the mailbox's Stalwart account id
   * @param position zero-based offset ((page - 1) * limit)
   * @param limit page size (1..100)
   */
  async listMessages(
    accountId: string,
    position: number,
    limit: number,
  ): Promise<{ total: number; messages: EmailSummary[] }> {
    const query = await this.call(USING_MAIL, [
      ["Email/query", { accountId, position, limit, sort: [{ property: "receivedAt", isAscending: false }] }, "eq"],
    ]);
    const queryArgs = query.get("eq") ?? {};
    const ids = Array.isArray(queryArgs.ids) ? (queryArgs.ids as string[]) : [];
    const total = typeof queryArgs.total === "number" ? queryArgs.total : ids.length;
    if (ids.length === 0) return { total, messages: [] };
    const fetched = await this.call(USING_MAIL, [
      [
        "Email/get",
        {
          accountId,
          ids,
          properties: ["id", "subject", "receivedAt", "from", "to", "hasAttachment", "preview", "keywords"],
        },
        "eg",
      ],
    ]);
    const data = JmapClient.objects(fetched.get("eg") ?? {});
    const messages: EmailSummary[] = data.map((item) => ({
      id: String(item.id ?? ""),
      subject: typeof item.subject === "string" ? item.subject : null,
      receivedAt: typeof item.receivedAt === "string" ? item.receivedAt : null,
      from: Array.isArray(item.from) ? (item.from as EmailSummary["from"]) : [],
      to: Array.isArray(item.to) ? (item.to as EmailSummary["to"]) : [],
      hasAttachment: item.hasAttachment === true,
      preview: typeof item.preview === "string" ? item.preview : null,
      keywords:
        typeof item.keywords === "object" && item.keywords !== null
          ? (item.keywords as Record<string, boolean>)
          : {},
    }));
    return { total, messages };
  }
}
